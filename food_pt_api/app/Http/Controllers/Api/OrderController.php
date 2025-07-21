<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\OrderItem;
class OrderController extends Controller
{
    public function index(Request $request){
        // pay_method:
        // 0 offline
        // 1 online
        // state
        // 0 chua tra tien
        // 1 da tra tien
        $user = $request->user(); 

        $orders=Order::with('order_item')->where('user_id',$user->id)->get();

        return response()->json($orders);
    }
            // $table->id();
            // $table->foreignId('user_id')->constrained()->onDelete('cascade');
            // $table->bigInteger('product_amount');
            // $table->bigInteger('ship_fee');
            // $table->string('ship_address');
            // $table->smallInteger('pay_method');
            // $table->smallInteger('state');
            // $table->string('pay_code')->nullable();
            // $table->string('pay_date')->nullable();
            // $table->timestamps();

    public function store(Request $request){
        $user = $request->user();
        $product_amount=$request->product_amount;
        $ship_fee=$request->ship_fee;
        $ship_address=$request->ship_address;
        $pay_method=$request->pay_method;
        $order_items=$request->order_items;

        $total_amount=$product_amount+$ship_fee;

        if($pay_method==0){
            
            $order=Order::create([
                'user_id'=>$user->id,
                'product_amount'=>$product_amount,
                'ship_fee'=>$ship_fee,
                'ship_address'=>$ship_address,
                'pay_method'=>$pay_method,
                'state'=>0,
            ]);

            foreach ($order_items as $order_item) {
                OrderItem::create([
                    'order_id'=>$order->id,
                    'product_id'=>$order_item['product']['id'],
                    'product_name'=>$order_item['product']['name'],
                    'price'=>$order_item['product']['price'],
                    'quantity'=>$order_item['quantity'],
                ]);
            }
            return response()->json([
                'status'=>'00',
                'redirect_url'=>null,
            ]);
        }

        if($pay_method==1){

            $vnp_TmnCode = "CUQPKO1T"; //Mã định danh merchant kết nối (Terminal Id)
            $vnp_HashSecret = "9Y90YPMR357XVC99TSWSDQ3MR4OE9HGE";
            $vnp_Url = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"; // URL test
            $vnp_Returnurl = route('vnpay.return'); // Link callback

            $vnp_TxnRef = uniqid(); // Tạo mã duy nhất dựa trên thời gian
            $vnp_OrderInfo = 'Thanh toán đơn hàng #' . $vnp_TxnRef;
            $vnp_OrderType = 'billpayment';
            $vnp_Amount = $total_amount * 100; // VNPay cần x100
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
            // 
            $order=Order::create([
                'user_id'=>$user->id,
                'product_amount'=>$product_amount,
                'ship_fee'=>$ship_fee,
                'ship_address'=>$ship_address,
                'pay_method'=>$pay_method,
                'pay_code'=>$vnp_TxnRef,
                'state'=>0,
            ]);
            foreach ($order_items as $order_item) {
                OrderItem::create([
                    'order_id'=>$order->id,
                    'product_id'=>$order_item['product']['id'],
                    'product_name'=>$order_item['product']['name'],
                    'price'=>$order_item['product']['price'],
                    'quantity'=>$order_item['quantity'],
                ]);
            }
            // 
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
                'status'=>'00',
                'vnp_Url'=>$vnp_Url,
            ]); 
        }
        
    }
}
