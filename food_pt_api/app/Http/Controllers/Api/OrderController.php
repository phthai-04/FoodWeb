<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Order::with('order_item')
            ->where('user_id', $request->user()->id)->latest('id')->get());
    }

    public function store(Request $request)
    {
        if (is_string($request->input('ship_phone'))) {
            $request->merge(['ship_phone' => preg_replace('/[\s().-]+/u', '', $request->input('ship_phone'))]);
        }

        $data = $request->validate([
            'pay_method' => 'required|integer|in:0,1',
            'ship_phone' => ['required', 'string', 'regex:/^\+?[0-9]{8,15}\z/'],
            'ship_address' => 'required|string|max:255',
            'order_items' => 'required|array|min:1',
            'order_items.*.id' => 'required|integer|distinct|min:1',
            'order_items.*.quantity' => 'required|integer|min:1',
            'request_key' => 'nullable|uuid',
            'expected_delivery_fee' => 'sometimes|integer|min:0',
        ], [
            'ship_phone.required' => 'Vui lòng nhập số điện thoại nhận hàng.',
            'ship_phone.regex' => 'Số điện thoại nhận hàng phải có từ 8 đến 15 chữ số.',
            'ship_address.required' => 'Vui lòng nhập địa chỉ nhận hàng.',
            'order_items.required' => 'Vui lòng chọn món trước khi đặt đơn.',
        ]);
        $userId = $request->user()->id;
        $payMethod = (int) $data['pay_method'];
        $settings = StoreSetting::current();
        if ($payMethod === 1 && !$settings->vnpay_enabled) {
            throw ValidationException::withMessages(['pay_method' => 'VNPay đang tạm ngưng. Vui lòng chọn thanh toán khi nhận hàng.']);
        }
        $requestKey = isset($data['request_key']) ? strtolower($data['request_key']) : null;
        $lines = collect($data['order_items'])->keyBy('id')->sortKeys();
        $fingerprint = $requestKey ? hash('sha256', json_encode([
            $payMethod, $data['ship_phone'], $data['ship_address'],
            $lines->map(fn ($item) => (int) $item['quantity'])->all(),
        ], JSON_THROW_ON_ERROR)) : null;

        $order = DB::transaction(function () use ($data, $userId, $lines, $payMethod, $requestKey, $fingerprint, $settings) {
            if ($requestKey) {
                User::whereKey($userId)->lockForUpdate()->firstOrFail();
                $existing = Order::where('user_id', $userId)->where('request_key', $requestKey)->first();
                if ($existing) {
                    abort_if($existing->request_fingerprint !== $fingerprint, 409, 'Yêu cầu đặt đơn đã được dùng.');
                    return $existing->load('order_item');
                }
            }

            if (isset($data['expected_delivery_fee']) && (int) $data['expected_delivery_fee'] !== (int) $settings->delivery_fee) {
                throw ValidationException::withMessages([
                    'expected_delivery_fee' => 'Phí giao đã thay đổi. Hãy quay về giỏ và tiếp tục đặt đơn để xem mức phí mới.',
                ]);
            }
            if ($payMethod === 0 && !$settings->cod_enabled) {
                throw ValidationException::withMessages(['pay_method' => 'Cửa hàng đang tạm ngưng nhận đơn COD.']);
            }
            $cart = Cart::with('product')->where('user_id', $userId)
                ->whereIn('id', $lines->keys())->orderBy('id')->lockForUpdate()->get();
            if ($cart->count() !== $lines->count()) {
                throw ValidationException::withMessages(['order_items' => 'Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại.']);
            }

            $items = $cart->map(function ($item) use ($lines) {
                if (!$item->product || (int) $item->quantity !== (int) $lines[$item->id]['quantity']) {
                    throw ValidationException::withMessages(['order_items' => 'Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại.']);
                }
                if (!$item->product->is_available) {
                    throw ValidationException::withMessages(['order_items' => 'Có món đã hết hàng. Vui lòng chọn lại.']);
                }

                $product = $item->product;
                return [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'price' => (int) round($product->price * (100 - $product->discount_percent) / 100),
                    'quantity' => $item->quantity,
                ];
            });

            $order = Order::create([
                'user_id' => $userId,
                'product_amount' => $items->sum(fn ($item) => $item['price'] * $item['quantity']),
                'ship_fee' => $settings->delivery_fee,
                'ship_address' => $data['ship_address'],
                'ship_phone' => $data['ship_phone'],
                'pay_method' => $payMethod,
                'pay_code' => $payMethod === 1 ? Str::random(32) : null,
                'state' => 0,
                'request_key' => $requestKey,
                'request_fingerprint' => $fingerprint,
            ]);
            $order->order_item()->createMany($items->all());

            return $order->load('order_item');
        }, 3);

        if ($payMethod === 1 && (int) $order->state !== 1) {
            return response()->json(['status' => '00', 'vnp_Url' => $this->paymentUrl($request, $order)]);
        }

        return response()->json(['status' => '00', 'redirect_url' => null, 'order' => $order]);
    }

    private function paymentUrl(Request $request, Order $order): string
    {
        $vnp_TmnCode = "CUQPKO1T";
        $vnp_HashSecret = "9Y90YPMR357XVC99TSWSDQ3MR4OE9HGE";
        $vnp_Url = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";

        $inputData = [
            'vnp_Version' => '2.1.0',
            'vnp_TmnCode' => $vnp_TmnCode,
            'vnp_Amount' => ($order->product_amount + $order->ship_fee) * 100,
            'vnp_Command' => 'pay',
            'vnp_CreateDate' => now()->format('YmdHis'),
            'vnp_CurrCode' => 'VND',
            'vnp_IpAddr' => $request->ip(),
            'vnp_Locale' => 'vn',
            'vnp_OrderInfo' => 'Thanh toán đơn hàng #'.$order->pay_code,
            'vnp_OrderType' => 'billpayment',
            'vnp_ReturnUrl' => route('vnpay.return'),
            'vnp_TxnRef' => $order->pay_code,
        ];
        if ($request->filled('bank_code') && is_string($request->input('bank_code'))) {
            $inputData['vnp_BankCode'] = $request->input('bank_code');
        }

        ksort($inputData);
        $query = http_build_query($inputData);
        return $vnp_Url.'?'.$query.'&vnp_SecureHash='.hash_hmac('sha512', $query, $vnp_HashSecret);
    }
}
