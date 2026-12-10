<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderEvent;
use App\Support\OrderWorkflow;
use Illuminate\Http\Request;

class FulfillmentController extends Controller
{
    public function __construct(private OrderWorkflow $workflow) {}

    public function kitchen(Request $request)
    {
        $data = $request->validate(['page' => 'sometimes|integer|min:1', 'queue' => 'sometimes|in:active,prepared']);
        $today = now(AdminReportController::ZONE)->toDateString();
        [$from, $until] = AdminReportController::bounds($today, $today);
        $prepared = OrderEvent::where('action', 'ready')->where('created_at', '>=', $from)->where('created_at', '<', $until);
        $orders = Order::with('order_item:id,order_id,product_name,quantity');
        $fields = ['orders.id', 'orders.created_at', 'orders.fulfillment_status', 'orders.kitchen_note'];

        if (($data['queue'] ?? 'active') === 'prepared') {
            $completed = $prepared->selectRaw('order_id, MAX(created_at) AS prepared_at')->groupBy('order_id');
            $page = $orders->joinSub($completed, 'completed', 'orders.id', '=', 'completed.order_id')
                ->withCasts(['prepared_at' => 'datetime'])
                ->latest('completed.prepared_at')->latest('orders.id')
                ->paginate(18, [...$fields, 'completed.prepared_at']);

            return $page->toArray() + ['prepared_today_count' => $page->total()];
        }

        $page = $orders->whereIn('fulfillment_status', ['pending', 'confirmed', 'preparing'])
            ->where(fn ($orders) => $orders->where('fulfillment_status', '!=', 'pending')
                ->orWhere('pay_method', 0)->orWhere('state', 1))
            ->latest('orders.id')->paginate(18, $fields);

        return $page->toArray() + ['prepared_today_count' => $prepared->distinct()->count('order_id')];
    }

    public function kitchenStatus(Request $request, int $order)
    {
        $data = $request->validate(['status' => 'required|in:confirmed,preparing,ready']);
        $updated = $this->workflow->transition($order, $request->user(), $data['status']);

        return $updated->only(['id', 'fulfillment_status']);
    }

    public function delivery(Request $request)
    {
        $data = $request->validate(['page' => 'sometimes|integer|min:1', 'queue' => 'sometimes|in:available,mine,history']);
        $queue = $data['queue'] ?? 'available';
        $summary = ['id', 'created_at', 'fulfillment_status', 'state', 'pay_method', 'product_amount', 'ship_fee'];
        if ($queue === 'available') {
            return Order::where('fulfillment_status', 'ready')
                ->orWhere(fn ($legacy) => $legacy->where('fulfillment_status', 'delivering')->whereNull('delivery_user_id'))
                ->latest('updated_at')->latest('id')->paginate(15, $summary);
        }
        $orders = Order::where('delivery_user_id', $request->user()->id);
        if ($queue === 'history') {
            return $orders->whereIn('fulfillment_status', ['delivered', 'cancelled'])->latest('id')
                ->paginate(15, $summary);
        }

        return $orders->where(function ($query) {
            $query->whereIn('fulfillment_status', ['delivering', 'delivery_failed'])
                ->orWhere(fn ($cash) => $cash->where('fulfillment_status', 'delivered')->where('pay_method', 0)->where('state', 0));
        })->with('user:id,name')->latest('updated_at')->latest('id')->paginate(15, [
            'id', 'created_at', 'user_id', 'fulfillment_status', 'ship_address', 'ship_phone',
            'state', 'pay_method', 'product_amount', 'ship_fee', 'delivery_failure_reason',
        ])->through(function (Order $order) {
            if ($order->fulfillment_status !== 'delivering') {
                $order->makeHidden(['ship_address', 'ship_phone', 'user']);
            }

            return $order->makeVisible('delivery_failure_reason');
        });
    }

    public function claim(Request $request, int $order)
    {
        $updated = $this->workflow->claim($order, $request->user());

        return $updated->only(['id', 'fulfillment_status']);
    }

    public function deliveryStatus(Request $request, int $order)
    {
        $data = $request->validate([
            'status' => 'required|in:delivered,delivery_failed',
            'reason' => 'required_if:status,delivery_failed|nullable|string|max:255',
        ], ['reason.required_if' => 'Vui lòng ghi lý do giao không thành công.']);
        $updated = $this->workflow->transition($order, $request->user(), $data['status'], $data['reason'] ?? null, courierOnly: true);

        return $updated->only(['id', 'fulfillment_status']);
    }

    public function deliveryCash(Request $request, int $order)
    {
        $updated = $this->workflow->recordCash($order, $request->user(), courierOnly: true);

        return $updated->only(['id', 'state']);
    }
}
