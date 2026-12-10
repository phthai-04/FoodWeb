<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class VnpayIpnTest extends TestCase
{
    use RefreshDatabase;

    public function test_ipn_verifies_and_records_a_vnpay_payment_once(): void
    {
        config(['services.vnpay.tmn_code' => 'FOODTEST', 'services.vnpay.hash_secret' => 'test-secret']);
        Http::fake([config('services.vnpay.query_url') => Http::response(['vnp_ResponseCode' => '91'])]);
        $order = Order::create([
            'user_id' => User::factory()->create()->id,
            'product_amount' => 50000, 'ship_fee' => 20000, 'ship_address' => 'Test',
            'pay_method' => 1, 'pay_code' => 'demo-order', 'state' => 0,
        ]);
        $path = '/api/vnpay/ipn';
        $this->getJson($path.'?vnp_TxnRef=demo-order&vnp_ResponseCode=00')
            ->assertOk()->assertJsonPath('RspCode', '97');
        $this->getJson($path.'?'.$this->signed(['vnp_TmnCode' => 'OTHER']))
            ->assertOk()->assertJsonPath('RspCode', '97');
        $this->getJson($path.'?'.$this->signed(['vnp_TxnRef' => 'missing']))
            ->assertOk()->assertJsonPath('RspCode', '01');
        $this->getJson($path.'?'.$this->signed(['vnp_Amount' => '7000001']))
            ->assertOk()->assertJsonPath('RspCode', '04');
        $this->getJson($path.'?'.$this->signed(['vnp_TransactionStatus' => '02']))
            ->assertOk()->assertJsonPath('RspCode', '00');
        $cart = rtrim(config('app.frontend_url'), '/').'/cart';
        $this->get('/api/vnpay/return?'.$this->signed())->assertRedirect($cart.'?vnpay=pending&order='.$order->id);
        $this->assertSame(0, (int) $order->fresh()->state);

        $this->getJson($path.'?'.$this->signed())->assertOk()->assertJsonPath('RspCode', '00');
        $this->assertSame(1, (int) $order->fresh()->state);
        $this->assertSame('20261210124500', $order->fresh()->pay_date);
        $this->get('/api/vnpay/return?'.$this->signed())->assertRedirect($cart.'?vnpay=paid&order='.$order->id);
        $this->getJson($path.'?'.$this->signed(['vnp_PayDate' => '20261210130000']))
            ->assertOk()->assertJsonPath('RspCode', '02');
        $this->assertSame('20261210124500', $order->fresh()->pay_date);
    }

    public function test_admin_can_enable_sandbox_only_after_the_credentials_are_configured(): void
    {
        config(['services.vnpay.tmn_code' => null, 'services.vnpay.hash_secret' => null]);
        $admin = User::factory()->create(['is_admin' => true]);
        $this->withToken($admin->createToken('admin', ['admin'])->plainTextToken);
        $settings = StoreSetting::current()->only(['delivery_fee', 'cod_enabled', 'contact_phone', 'contact_email', 'contact_address']);
        $path = '/api/admin/settings';

        $this->putJson($path, $settings + ['vnpay_enabled' => true])->assertUnprocessable()
            ->assertJsonValidationErrors('vnpay_enabled');
        $this->getJson('/api/store-settings')->assertOk()->assertJsonPath('vnpay_enabled', false);

        config(['services.vnpay.tmn_code' => 'FOODTEST', 'services.vnpay.hash_secret' => 'test-secret']);
        $this->putJson($path, $settings + ['vnpay_enabled' => true])->assertOk()->assertJsonPath('vnpay_enabled', true);
        $this->getJson('/api/store-settings')->assertOk()->assertJsonPath('vnpay_enabled', true);
        $this->putJson($path, $settings + ['vnpay_enabled' => false])->assertOk()->assertJsonPath('vnpay_enabled', false);
    }

    public function test_checkout_signs_the_stored_order_amount_and_sends_the_customer_to_sandbox(): void
    {
        config(['services.vnpay.tmn_code' => 'FOODTEST', 'services.vnpay.hash_secret' => 'test-secret']);
        StoreSetting::current()->update(['vnpay_enabled' => true, 'delivery_fee' => 20000]);
        $customer = User::factory()->create();
        $category = Category::forceCreate(['name' => 'Món thử']);
        $product = Product::create(['category_id' => $category->id, 'name' => 'Bánh mì',
            'description' => 'Món thử', 'price' => 25000, 'discount_percent' => 0, 'is_available' => true]);
        $line = Cart::create(['user_id' => $customer->id, 'product_id' => $product->id, 'quantity' => 2]);
        $this->withToken($customer->createToken('customer')->plainTextToken);
        $url = $this->postJson('/api/orders', [
            'pay_method' => 1, 'ship_phone' => '0900000000', 'ship_address' => 'Cần Thơ',
            'order_items' => [['id' => $line->id, 'quantity' => 2]], 'product_amount' => 1, 'ship_fee' => 1,
        ])->assertOk()->json('vnp_Url');
        $order = $customer->order()->sole();
        $this->assertSame('sandbox.vnpayment.vn', parse_url($url, PHP_URL_HOST));
        parse_str(parse_url($url, PHP_URL_QUERY), $fields);
        $this->assertSame('7000000', $fields['vnp_Amount']);
        $this->assertSame($order->pay_code, $fields['vnp_TxnRef']);
        $this->assertSame($order->vnpay_transaction_date, $fields['vnp_CreateDate']);
        $signature = $fields['vnp_SecureHash'];
        unset($fields['vnp_SecureHash']);
        ksort($fields);
        $this->assertSame(hash_hmac('sha512', http_build_query($fields, '', '&', PHP_QUERY_RFC1738), 'test-secret'), $signature);
        $this->assertSame(0, (int) $order->state);
    }

    public function test_return_confirms_a_payment_using_the_verified_query_response_without_ipn(): void
    {
        config(['services.vnpay.tmn_code' => 'FOODTEST', 'services.vnpay.hash_secret' => 'test-secret']);
        $order = $this->unpaidOrder();
        Http::fake([config('services.vnpay.query_url') => Http::response($this->signedQueryResult())]);
        $cart = rtrim(config('app.frontend_url'), '/').'/cart';

        $this->get('/api/vnpay/return?'.$this->signed())
            ->assertRedirect($cart.'?vnpay=paid&order='.$order->id);
        $this->assertSame(1, (int) $order->fresh()->state);
        $this->assertSame('20261210124500', $order->fresh()->pay_date);
        Http::assertSent(function (Request $request) use ($order) {
            $data = $request->data();
            $hash = implode('|', [
                $data['vnp_RequestId'], $data['vnp_Version'], 'querydr', 'FOODTEST', $order->pay_code,
                $order->vnpay_transaction_date, $data['vnp_CreateDate'], $data['vnp_IpAddr'], $data['vnp_OrderInfo'],
            ]);

            return $request->method() === 'POST' && $request->url() === config('services.vnpay.query_url')
                && $data['vnp_TransactionDate'] === $order->vnpay_transaction_date
                && $data['vnp_SecureHash'] === hash_hmac('sha512', $hash, 'test-secret');
        });
    }

    public function test_only_the_owner_can_recheck_and_unverified_query_results_do_not_mark_an_order_paid(): void
    {
        config(['services.vnpay.tmn_code' => 'FOODTEST', 'services.vnpay.hash_secret' => 'test-secret']);
        $order = $this->unpaidOrder();
        Http::fake([config('services.vnpay.query_url') => Http::sequence()
            ->push(['vnp_SecureHash' => str_repeat('0', 128)] + $this->signedQueryResult())
            ->push($this->signedQueryResult(['vnp_Amount' => '7000001']))
            ->push($this->signedQueryResult())]);
        $path = '/api/vnpay/orders/'.$order->id.'/check';

        $this->withToken(User::factory()->create()->createToken('customer')->plainTextToken);
        $this->postJson($path)->assertNotFound();
        Http::assertNothingSent();
        app('auth')->forgetGuards();
        $this->withToken($order->user->createToken('customer')->plainTextToken);
        $this->postJson($path)->assertOk()->assertJsonPath('state', 0);
        $this->postJson($path)->assertOk()->assertJsonPath('state', 0);
        Http::assertSentCount(1);
        $this->travel(9)->seconds();
        $this->postJson($path)->assertOk()->assertJsonPath('state', 0);
        $this->travel(9)->seconds();
        $this->postJson($path)->assertOk()->assertJsonPath('state', 1);
        $this->assertSame(1, (int) $order->fresh()->state);
    }

    private function unpaidOrder(): Order
    {
        $order = Order::create([
            'user_id' => User::factory()->create()->id,
            'product_amount' => 50000, 'ship_fee' => 20000, 'ship_address' => 'Test',
            'pay_method' => 1, 'pay_code' => 'demo-order', 'state' => 0,
        ]);
        $order->forceFill(['vnpay_transaction_date' => '20261210124400'])->save();

        return $order;
    }

    private function signedQueryResult(array $overrides = []): array
    {
        $data = array_replace([
            'vnp_ResponseId' => 'query-result', 'vnp_Command' => 'querydr', 'vnp_ResponseCode' => '00',
            'vnp_Message' => 'Success', 'vnp_TmnCode' => 'FOODTEST', 'vnp_TxnRef' => 'demo-order',
            'vnp_Amount' => '7000000', 'vnp_BankCode' => 'NCB', 'vnp_PayDate' => '20261210124500',
            'vnp_TransactionNo' => '123456', 'vnp_TransactionType' => '01', 'vnp_TransactionStatus' => '00',
            'vnp_OrderInfo' => 'Thanh toan demo', 'vnp_PromotionCode' => '', 'vnp_PromotionAmount' => '',
        ], $overrides);

        return $data + ['vnp_SecureHash' => hash_hmac('sha512', implode('|', $data), 'test-secret')];
    }

    private function signed(array $overrides = []): string
    {
        $fields = $overrides + [
            'vnp_TmnCode' => 'FOODTEST', 'vnp_TxnRef' => 'demo-order',
            'vnp_Amount' => '7000000', 'vnp_ResponseCode' => '00', 'vnp_TransactionStatus' => '00',
            'vnp_PayDate' => '20261210124500', 'vnp_OrderInfo' => 'Thanh toán đơn hàng',
        ];
        ksort($fields);
        $query = http_build_query($fields, '', '&', PHP_QUERY_RFC1738);

        return $query.'&vnp_SecureHash='.hash_hmac('sha512', $query, 'test-secret');
    }
}
