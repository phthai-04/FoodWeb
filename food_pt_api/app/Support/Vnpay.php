<?php

namespace App\Support;

use App\Models\Order;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class Vnpay
{
    private const QUERY_RESPONSE_FIELDS = [
        'vnp_ResponseId', 'vnp_Command', 'vnp_ResponseCode', 'vnp_Message', 'vnp_TmnCode', 'vnp_TxnRef',
        'vnp_Amount', 'vnp_BankCode', 'vnp_PayDate', 'vnp_TransactionNo', 'vnp_TransactionType',
        'vnp_TransactionStatus', 'vnp_OrderInfo', 'vnp_PromotionCode', 'vnp_PromotionAmount',
    ];

    public static function configured(): bool
    {
        return filled(config('services.vnpay.tmn_code')) && filled(config('services.vnpay.hash_secret'));
    }

    public static function paymentUrl(Request $request, Order $order): string
    {
        $createdAt = now('Asia/Ho_Chi_Minh');
        if ($order->vnpay_transaction_date === null) {
            Order::whereKey($order->id)->whereNull('vnpay_transaction_date')
                ->update(['vnpay_transaction_date' => $createdAt->format('YmdHis')]);
            $order->refresh();
        }
        $fields = [
            'vnp_Version' => '2.1.0',
            'vnp_TmnCode' => config('services.vnpay.tmn_code'),
            'vnp_Amount' => self::amount($order),
            'vnp_Command' => 'pay',
            'vnp_CreateDate' => $order->vnpay_transaction_date,
            'vnp_ExpireDate' => $createdAt->copy()->addMinutes(15)->format('YmdHis'),
            'vnp_CurrCode' => 'VND',
            'vnp_IpAddr' => $request->ip(),
            'vnp_Locale' => 'vn',
            'vnp_OrderInfo' => 'Thanh toan don hang '.$order->pay_code,
            'vnp_OrderType' => 'billpayment',
            'vnp_ReturnUrl' => config('services.vnpay.return_url') ?: route('vnpay.return'),
            'vnp_TxnRef' => $order->pay_code,
        ];
        if ($request->filled('bank_code') && is_string($request->input('bank_code'))) {
            $fields['vnp_BankCode'] = $request->input('bank_code');
        }

        $query = self::encode($fields);
        return config('services.vnpay.payment_url').'?'.$query.'&vnp_SecureHash='.self::signature($query);
    }

    public static function verifiedFields(Request $request): ?array
    {
        parse_str($request->server('QUERY_STRING', ''), $query);
        $signature = $query['vnp_SecureHash'] ?? null;
        if (!is_string($signature) || !preg_match('/\A[0-9a-f]{128}\z/i', $signature) || !self::configured()) {
            return null;
        }

        unset($query['vnp_SecureHash'], $query['vnp_SecureHashType']);
        $fields = array_filter($query, fn ($key) => str_starts_with((string) $key, 'vnp_'), ARRAY_FILTER_USE_KEY);
        foreach ($fields as $value) {
            if (!is_string($value)) {
                return null;
            }
        }
        if (($fields['vnp_TmnCode'] ?? null) !== config('services.vnpay.tmn_code')
            || !hash_equals(self::signature(self::encode($fields)), strtolower($signature))) {
            return null;
        }

        return $fields;
    }

    public static function amount(Order $order): int
    {
        return ((int) $order->product_amount + (int) $order->ship_fee) * 100;
    }

    public static function matchesAmount(Order $order, ?string $amount): bool
    {
        return $amount !== null && ctype_digit($amount)
            && ltrim($amount, '0') === ltrim((string) self::amount($order), '0');
    }

    public static function recordPayment(Order $order, ?string $paidAt): void
    {
        Order::whereKey($order->id)->where('pay_method', 1)->where('pay_code', $order->pay_code)
            ->where('state', '!=', 1)
            ->update([
                'state' => 1,
                'pay_date' => filled($paidAt) ? $paidAt : now('Asia/Ho_Chi_Minh')->format('YmdHis'),
            ]);
    }

    public static function reconcile(Order $order, string $ip): bool
    {
        if ((int) $order->state === 1) {
            return true;
        }

        if (self::configured() && filled($order->pay_code) && Cache::add('vnpay-query:'.$order->id, true, 8)) {
            $payment = self::queryPayment($order, $ip);
            if ($payment !== null) {
                self::recordPayment($order, $payment['vnp_PayDate'] ?? null);
            }
        }

        return (int) $order->refresh()->state === 1;
    }

    private static function queryPayment(Order $order, string $ip): ?array
    {
        // Orders created before the transaction date was stored use their original creation time.
        $transactionDate = $order->vnpay_transaction_date
            ?? $order->created_at->copy()->timezone('Asia/Ho_Chi_Minh')->format('YmdHis');
        $fields = [
            'vnp_RequestId' => Str::random(32),
            'vnp_Version' => '2.1.0',
            'vnp_Command' => 'querydr',
            'vnp_TmnCode' => config('services.vnpay.tmn_code'),
            'vnp_TxnRef' => $order->pay_code,
            'vnp_TransactionDate' => $transactionDate,
            'vnp_CreateDate' => now('Asia/Ho_Chi_Minh')->format('YmdHis'),
            'vnp_IpAddr' => $ip,
            'vnp_OrderInfo' => 'Tra cuu don hang '.$order->pay_code,
        ];
        $fields['vnp_SecureHash'] = self::signature(implode('|', $fields));

        try {
            $response = Http::acceptJson()->connectTimeout(3)->timeout(6)
                ->withOptions(['verify' => config('services.vnpay.ca_bundle') ?: true])
                ->withoutRedirecting()->post(config('services.vnpay.query_url'), $fields);
        } catch (ConnectionException) {
            return null;
        }
        $result = $response->json();
        if (!$response->successful() || !is_array($result)) {
            return null;
        }

        $signed = [];
        foreach (self::QUERY_RESPONSE_FIELDS as $key) {
            $value = $result[$key] ?? '';
            if (!is_string($value) && !is_int($value)) {
                return null;
            }
            $signed[$key] = (string) $value;
        }
        $signature = $result['vnp_SecureHash'] ?? '';
        if (!is_string($signature) || !hash_equals(self::signature(implode('|', $signed)), strtolower($signature))
            || !in_array($signed['vnp_Command'], ['', 'querydr'], true)
            || $signed['vnp_ResponseCode'] !== '00'
            || $signed['vnp_TmnCode'] !== $fields['vnp_TmnCode']
            || $signed['vnp_TxnRef'] !== $order->pay_code
            || $signed['vnp_TransactionType'] !== '01'
            || $signed['vnp_TransactionStatus'] !== '00'
            || !self::matchesAmount($order, $signed['vnp_Amount'])) {
            return null;
        }

        return $signed;
    }

    private static function encode(array $fields): string
    {
        ksort($fields, SORT_STRING);
        return http_build_query($fields, '', '&', PHP_QUERY_RFC1738);
    }

    private static function signature(string $query): string
    {
        return hash_hmac('sha512', $query, config('services.vnpay.hash_secret'));
    }
}
