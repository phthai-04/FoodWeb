<?php

namespace App\Http\Controllers\Api;

use App\Models\StoreSetting;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Order;
class VNPayConTroller extends Controller
{
    public function createPayment(Request $request)
    {
        abort_unless(StoreSetting::current()->vnpay_enabled, 503, 'VNPay đang tạm ngưng.');
        $vnp_TmnCode = "WNXIQUTX"; //Mã định danh merchant kết nối (Terminal Id)
        $vnp_HashSecret = "DOGHF13DGKWT0UXUML05NM5O09YI6FAL";
        $vnp_Url = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"; // URL test
        $vnp_Returnurl = route('vnpay.return'); // Link callback

        $vnp_TxnRef = rand(1,10000);
        $vnp_OrderInfo = 'Thanh toán đơn hàng #' . $vnp_TxnRef;
        $vnp_OrderType = 'billpayment';
        $vnp_Amount = $request->amount * 100; // VNPay cần x100
        $vnp_Locale = 'vn';
        $vnp_BankCode = $request->bank_code ?? '';
        $vnp_IpAddr = $request->ip();

        $inputData = array(
            "vnp_Version" => "2.1.0",
            "vnp_TmnCode" => $vnp_TmnCode,
            "vnp_Amount" => $vnp_Amount,
            "vnp_Command" => "pay",
            "vnp_CreateDate" => now()->format('YmdHis'),
            "vnp_CurrCode" => "VND",
            "vnp_IpAddr" => $vnp_IpAddr,
            "vnp_Locale" => $vnp_Locale,
            "vnp_OrderInfo" => $vnp_OrderInfo,
            "vnp_OrderType" => $vnp_OrderType,
            "vnp_ReturnUrl" => $vnp_Returnurl,
            "vnp_TxnRef" => $vnp_TxnRef
        );

        if (isset($vnp_BankCode) && $vnp_BankCode != "") {
            $inputData['vnp_BankCode'] = $vnp_BankCode;
        }

        ksort($inputData);
        $query = "";
        $i = 0;
        $hashdata = "";
        foreach ($inputData as $key => $value) {
            if ($i == 1) {
                $hashdata .= '&' . urlencode($key) . "=" . urlencode($value);
            } else {
                $hashdata .= urlencode($key) . "=" . urlencode($value);
                $i = 1;
            }
            $query .= urlencode($key) . "=" . urlencode($value) . '&';
        }

        $vnp_Url = $vnp_Url . "?" . $query;
        if (isset($vnp_HashSecret)) {
            $vnpSecureHash =   hash_hmac('sha512', $hashdata, $vnp_HashSecret);//  
            $vnp_Url .= 'vnp_SecureHash=' . $vnpSecureHash;
        }

        return response()->json([
            'vnp_Url'=>$vnp_Url,
        ]); 
    }

    public function vnpayReturn(Request $request)
    {
        abort_unless(StoreSetting::current()->vnpay_enabled, 503, 'VNPay đang tạm ngưng.');
        $inputData = $request->all();

        if ($inputData['vnp_ResponseCode'] == '00') {
            $order=Order::where('pay_code',$request->vnp_TxnRef)->first();
            $order->state = 1; // 1 = đã thanh toán
            $order->pay_date =$request->vnp_PayDate; // nếu có cột ngày giờ thanh toán
            $order->save();
            return response()->json(['message' => 'Thanh toán thành công!', 'data' => $inputData]);
        } else {
            // Thất bại
            return response()->json(['message' => 'Thanh toán thất bại!', 'data' => $inputData]);
        }
    }


}
