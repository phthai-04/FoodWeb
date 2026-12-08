<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminOrderController extends Controller
{
    public const NEXT = [
        'pending' => ['confirmed', 'cancelled'],
        'confirmed' => ['preparing', 'cancelled'],
        'preparing' => ['delivering', 'cancelled'],
        'delivering' => ['delivered', 'cancelled'],
        'delivered' => [],
        'cancelled' => [],
    ];

    public function index(Request $request)
    {
        $filters = $request->validate([
            'page' => 'sometimes|integer|min:1',
            'per_page' => 'sometimes|integer|min:1|max:50',
            'status' => ['nullable', Rule::in(array_keys(self::NEXT))],
            'q' => 'nullable|string|max:100',
            'date' => 'nullable|date_format:Y-m-d',
            'customer_id' => 'nullable|integer|min:1',
        ]);
        $orders = Order::with(['user:id,name', 'order_item:id,order_id,product_name,price,quantity']);
        if (filled($filters['status'] ?? null)) {
            $orders->where('fulfillment_status', $filters['status']);
        }
        if (filled($filters['customer_id'] ?? null)) {
            $orders->where('user_id', $filters['customer_id']);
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
        ]);
    }

    public function show(Order $order)
    {
        return $order->load(['user:id,name', 'order_item', 'events.actor:id,name']);
    }

    public function confirm(Request $request, Order $order)
    {
        return $this->transition($request, $order->id, 'confirmed');
    }

    public function status(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(array_keys(self::NEXT))],
            'reason' => 'required_if:status,cancelled|nullable|string|max:255',
        ], ['reason.required_if' => 'Vui lòng ghi lý do hủy đơn.']);

        return $this->transition($request, $order->id, $data['status'], $data['reason'] ?? null);
    }

    public function recordCash(Request $request, Order $order)
    {
        return DB::transaction(function () use ($request, $order) {
            $target = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            abort_unless((int) $target->pay_method === 0, 409, 'Chỉ có thể ghi nhận thu tiền cho đơn COD.');
            abort_unless(in_array($target->fulfillment_status, ['delivering', 'delivered'], true),
                409, 'Chỉ ghi nhận thu tiền khi đơn đang giao hoặc đã giao.');
            if ((int) $target->state !== 1) {
                $target->forceFill(['state' => 1, 'pay_date' => now()->toIso8601String()])->save();
                $target->events()->create(['user_id' => $request->user()->id, 'action' => 'cash_received']);
            }

            return $this->show($target);
        });
    }

    private function transition(Request $request, int $id, string $next, ?string $reason = null)
    {
        return DB::transaction(function () use ($request, $id, $next, $reason) {
            $order = Order::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($order->fulfillment_status === $next) {
                return $this->show($order);
            }
            abort_unless(in_array($next, self::NEXT[$order->fulfillment_status] ?? [], true),
                409, 'Trạng thái đơn đã thay đổi. Hãy tải lại và thử lại.');
            $order->fulfillment_status = $next;
            if ($next === 'confirmed') $order->confirmed_at = now();
            if ($next === 'cancelled') $order->cancellation_reason = $reason;
            $order->save();
            $order->events()->create(['user_id' => $request->user()->id, 'action' => $next, 'note' => $reason]);

            return $this->show($order);
        });
    }
}
