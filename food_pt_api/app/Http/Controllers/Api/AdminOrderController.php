<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Support\OrderWorkflow;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminOrderController extends Controller
{
    public function __construct(private OrderWorkflow $workflow) {}

    public function todayProgress()
    {
        $date = now(AdminReportController::ZONE)->toDateString();
        [$from, $until] = AdminReportController::bounds($date, $date);
        $groups = Order::where('created_at', '>=', $from)->where('created_at', '<', $until)
            ->selectRaw('fulfillment_status, COUNT(*) AS total')
            ->selectRaw(AdminReportController::COLLECTED_SQL)
            ->groupBy('fulfillment_status')->get();
        $counts = $groups->pluck('total', 'fulfillment_status')->map(fn ($total) => (int) $total);

        return [
            'date' => $date,
            'total' => $counts->sum(),
            'counts' => $counts,
            'collected' => (int) $groups->sum('collected'),
        ];
    }

    public function index(Request $request)
    {
        $filters = $request->validate([
            'page' => 'sometimes|integer|min:1',
            'per_page' => 'sometimes|integer|min:1|max:50',
            'status' => ['nullable', Rule::in(array_keys(OrderWorkflow::NEXT))],
            'q' => 'nullable|string|max:100',
            'date' => 'nullable|date_format:Y-m-d',
            'customer_id' => 'nullable|integer|min:1',
            'courier_id' => 'nullable|integer|min:1',
        ]);
        $orders = Order::with(['user:id,name', 'courier:id,name', 'order_item:id,order_id,product_name,price,quantity']);
        if (filled($filters['status'] ?? null)) {
            $orders->where('fulfillment_status', $filters['status']);
        }
        if (filled($filters['customer_id'] ?? null)) {
            $orders->where('user_id', $filters['customer_id']);
        }
        if (filled($filters['courier_id'] ?? null)) {
            $orders->where('delivery_user_id', $filters['courier_id']);
        }
        if (filled($filters['date'] ?? null)) {
            [$from, $until] = AdminReportController::bounds($filters['date'], $filters['date']);
            $orders->where('created_at', '>=', $from)->where('created_at', '<', $until);
        }
        if (filled($filters['q'] ?? null)) {
            $text = trim($filters['q']);
            $pattern = '%'.strtr($text, ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $orders->where(function ($query) use ($text, $pattern) {
                $query->whereRaw("ship_phone LIKE ? ESCAPE '!'", [$pattern])
                    ->orWhereHas('user', fn ($customer) => $customer->whereRaw("name LIKE ? ESCAPE '!'", [$pattern]));
                if (ctype_digit(ltrim($text, '#'))) {
                    $query->orWhere('id', ltrim($text, '#'));
                }
            });
        }

        return $orders->latest('id')->paginate($filters['per_page'] ?? 12, [
            'id', 'user_id', 'ship_address', 'ship_phone', 'product_amount', 'ship_fee',
            'pay_method', 'state', 'confirmed_at', 'fulfillment_status', 'created_at', 'cancellation_reason',
            'delivery_user_id',
        ]);
    }

    public function show(Order $order)
    {
        return $order->load(['user:id,name', 'courier:id,name', 'order_item', 'events.actor:id,name'])
            ->makeVisible('delivery_failure_reason');
    }

    public function status(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'required|in:cancelled',
            'reason' => 'required|string|max:255',
        ], ['reason.required' => 'Vui lòng ghi lý do hủy.']);

        return $this->show($this->workflow->transition($order->id, $request->user(), $data['status'], $data['reason'] ?? null));
    }

    public function recordCash(Request $request, Order $order)
    {
        return $this->show($this->workflow->recordCash($order->id, $request->user()));
    }

    public function reopen(Request $request, Order $order)
    {
        return $this->show($this->workflow->reopen($order->id, $request->user()));
    }
}
