<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Support\Vnpay;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class VNPayConTroller extends Controller
{
    public function createPayment(Request $request): JsonResponse
    {
        abort_unless(StoreSetting::current()->vnpay_enabled && Vnpay::configured(), 503, 'VNPay đang tạm ngưng.');
        $data = $request->validate(['order_id' => 'required|integer|min:1']);
        $order = Order::where('user_id', $request->user()->id)->where('pay_method', 1)->findOrFail($data['order_id']);
        abort_if((int) $order->state !== 0 || $order->fulfillment_status === 'cancelled' || blank($order->pay_code),
            409, 'Đơn hàng không thể thanh toán.');

        return response()->json(['vnp_Url' => Vnpay::paymentUrl($request, $order)]);
    }

    public function ipn(Request $request): JsonResponse
    {
        $fields = Vnpay::verifiedFields($request);
        [$code, $message, $orderId] = $fields === null
            ? ['97', 'Invalid signature', null]
            : $this->processIpn($fields);

        if ($request->query->has('vnp_SecureHash') || $request->query->has('vnp_TxnRef')) {
            Log::info('VNPay IPN processed', [
                'order_id' => $orderId,
                'signature_valid' => $fields !== null,
                'payment_success_reported' => $fields === null ? null : $this->isSuccessfulPayment($fields),
                'rsp_code' => $code,
            ]);
        }

        return response()->json(['RspCode' => $code, 'Message' => $message]);
    }

    private function processIpn(array $fields): array
    {
        if (blank($fields['vnp_TxnRef'] ?? null)) {
            return ['01', 'Order not found', null];
        }
        if (!isset($fields['vnp_ResponseCode'], $fields['vnp_TransactionStatus'])) {
            return ['99', 'Invalid transaction status', null];
        }

        return DB::transaction(function () use ($fields) {
            $order = Order::where('pay_method', 1)->where('pay_code', $fields['vnp_TxnRef'])
                ->lockForUpdate()->first();
            if (!$order) {
                return ['01', 'Order not found', null];
            }
            if (!Vnpay::matchesAmount($order, $fields['vnp_Amount'] ?? null)) {
                return ['04', 'Invalid amount', $order->id];
            }
            if ((int) $order->state === 1) {
                return ['02', 'Order already confirmed', $order->id];
            }
            if ($this->isSuccessfulPayment($fields)) {
                Vnpay::recordPayment($order, $fields['vnp_PayDate'] ?? null);
            }

            return ['00', 'Confirm success', $order->id];
        }, 3);
    }

    public function vnpayReturn(Request $request): RedirectResponse
    {
        $fields = Vnpay::verifiedFields($request);
        abort_unless($fields, 400, 'Không xác minh được phản hồi từ VNPay.');
        $order = Order::where('pay_method', 1)->where('pay_code', $fields['vnp_TxnRef'] ?? '')->firstOrFail();
        abort_unless(Vnpay::matchesAmount($order, $fields['vnp_Amount'] ?? null), 400, 'Số tiền thanh toán không khớp.');
        if ((int) $order->state === 1) {
            $result = 'paid';
        } elseif ($this->isSuccessfulPayment($fields)) {
            $result = Vnpay::reconcile($order, $request->ip()) ? 'paid' : 'pending';
        } else {
            $result = 'failed';
        }

        $query = http_build_query(['vnpay' => $result, 'order' => $order->id]);
        return redirect()->away(rtrim(config('app.frontend_url'), '/').'/cart?'.$query);
    }

    public function checkPayment(Request $request, int $order): JsonResponse
    {
        $payment = Order::where('user_id', $request->user()->id)->where('pay_method', 1)->findOrFail($order);
        return response()->json(['state' => (int) Vnpay::reconcile($payment, $request->ip())]);
    }

    private function isSuccessfulPayment(array $fields): bool
    {
        return ($fields['vnp_ResponseCode'] ?? null) === '00' && ($fields['vnp_TransactionStatus'] ?? null) === '00';
    }
}
