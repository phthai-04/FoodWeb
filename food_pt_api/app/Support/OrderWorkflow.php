<?php

namespace App\Support;

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderWorkflow
{
    public const NEXT = [
        'pending' => ['confirmed', 'cancelled'],
        'confirmed' => ['preparing', 'cancelled'],
        'preparing' => ['ready', 'cancelled'],
        'ready' => [],
        'delivering' => ['delivered', 'delivery_failed'],
        'delivery_failed' => [],
        'delivered' => [],
        'cancelled' => [],
    ];

    public const CANCELLABLE = ['pending', 'confirmed', 'preparing'];

    public function transition(int $id, User $actor, string $next, ?string $reason = null, bool $courierOnly = false): Order
    {
        return DB::transaction(function () use ($id, $actor, $next, $reason, $courierOnly) {
            $order = $this->lockOrder($id, $courierOnly ? $actor : null);
            if ($order->fulfillment_status === $next) {
                return $order;
            }
            if ($next === 'cancelled') {
                abort_unless(in_array($order->fulfillment_status, self::CANCELLABLE, true),
                    409, 'Chỉ có thể hủy đơn trước khi bếp chuẩn bị xong.');
            }
            abort_unless(in_array($next, self::NEXT[$order->fulfillment_status] ?? [], true),
                409, 'Trạng thái đơn đã thay đổi. Hãy tải lại và thử lại.');
            if ($next === 'confirmed') {
                abort_if((int) $order->pay_method === 1 && (int) $order->state !== 1,
                    409, 'Đơn đang chờ thanh toán trực tuyến.');
            }

            $order->fulfillment_status = $next;
            if ($next === 'confirmed') {
                $order->confirmed_at = now();
            }
            if ($next === 'cancelled') {
                $order->cancellation_reason = $reason;
            }
            if ($next === 'delivery_failed') {
                $order->delivery_failure_reason = $reason;
            }
            $order->save();
            $this->record($order, $actor, $next, $reason);

            return $order;
        }, 3);
    }

    public function claim(int $id, User $courier): Order
    {
        return DB::transaction(function () use ($id, $courier) {
            $order = $this->lockOrder($id);
            $delivering = $order->fulfillment_status === 'delivering';
            if ($delivering && (int) $order->delivery_user_id === $courier->id) {
                return $order;
            }
            // Older orders may already be marked as delivering before a courier was recorded.
            abort_unless($order->fulfillment_status === 'ready' || ($delivering && $order->delivery_user_id === null), 409,
                'Đơn đã có người nhận hoặc hiện chưa thể nhận giao.');

            $order->delivery_user_id = $courier->id;
            $order->fulfillment_status = 'delivering';
            $order->save();
            $this->record($order, $courier, 'delivery_claimed');

            return $order;
        }, 3);
    }

    public function reopen(int $id, User $actor): Order
    {
        return DB::transaction(function () use ($id, $actor) {
            $order = $this->lockOrder($id);
            abort_unless($order->fulfillment_status === 'delivery_failed', 409, 'Chỉ mở lại đơn giao không thành công.');
            $order->fulfillment_status = 'ready';
            $order->delivery_user_id = null;
            $order->delivery_failure_reason = null;
            $order->save();
            $this->record($order, $actor, 'delivery_reopened');

            return $order;
        }, 3);
    }

    public function recordCash(int $id, User $actor, bool $courierOnly = false): Order
    {
        return DB::transaction(function () use ($id, $actor, $courierOnly) {
            $order = $this->lockOrder($id, $courierOnly ? $actor : null);
            abort_unless((int) $order->pay_method === 0, 409, 'Chỉ có thể ghi nhận thu tiền cho đơn COD.');
            abort_unless(in_array($order->fulfillment_status, ['delivering', 'delivered'], true),
                409, 'Chỉ ghi nhận thu tiền khi đơn đang giao hoặc đã giao.');
            if ((int) $order->state !== 1) {
                $order->forceFill(['state' => 1, 'pay_date' => now()->toIso8601String()])->save();
                $this->record($order, $actor, 'cash_received');
            }

            return $order;
        }, 3);
    }

    private function lockOrder(int $id, ?User $courier = null): Order
    {
        return Order::whereKey($id)->when($courier, fn ($query) => $query->where('delivery_user_id', $courier->id))
            ->lockForUpdate()->firstOrFail();
    }

    private function record(Order $order, User $actor, string $action, ?string $note = null): void
    {
        $order->events()->create(['user_id' => $actor->id, 'action' => $action, 'note' => $note]);
    }
}
