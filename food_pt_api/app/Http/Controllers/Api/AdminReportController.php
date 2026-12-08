<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminReportController extends Controller
{
    public const ZONE = 'Asia/Ho_Chi_Minh';

    public static function bounds(string $from, string $to): array
    {
        return [
            CarbonImmutable::parse($from, self::ZONE)->startOfDay()->setTimezone(config('app.timezone')),
            CarbonImmutable::parse($to, self::ZONE)->addDay()->startOfDay()->setTimezone(config('app.timezone')),
        ];
    }

    public function index(Request $request)
    {
        [$from, $to] = $this->dates($request);
        $orders = $this->orders($from, $to);
        $totals = (clone $orders)->selectRaw(
            "COUNT(*) as placed, SUM(CASE WHEN fulfillment_status = 'delivered' THEN 1 ELSE 0 END) as delivered,
             SUM(CASE WHEN fulfillment_status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
             SUM(CASE WHEN state = 1 THEN product_amount + ship_fee ELSE 0 END) as collected"
        )->first();
        $top = DB::table('order_items')
            ->whereIn('order_id', $orders->where('fulfillment_status', 'delivered')->select('id'))
            ->selectRaw('product_name, SUM(quantity) as portions')->groupBy('product_name')
            ->orderByDesc('portions')->orderBy('product_name')->limit(8)->get();

        return ['from' => $from, 'to' => $to, 'summary' => array_map('intval', $totals->getAttributes()), 'top' => $top];
    }

    public function export(Request $request)
    {
        [$from, $to] = $this->dates($request);

        return response()->streamDownload(function () use ($from, $to) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Mã đơn', 'Ngày đặt', 'Tiến độ', 'Hình thức thanh toán', 'Đã thu tiền', 'Tổng tiền'], ',', '"', '');
            foreach ($this->orders($from, $to)->lazyByIdDesc() as $order) {
                fputcsv($file, [
                    $order->id, $order->created_at->copy()->timezone(self::ZONE)->format('Y-m-d H:i'),
                    $order->fulfillment_status, $order->pay_method ? 'VNPay' : 'COD',
                    $order->state === 1 ? 'Có' : 'Chưa', $order->product_amount + $order->ship_fee,
                ], ',', '"', '');
            }
            fclose($file);
        }, "food-pt-$from-$to.csv", ['Content-Type' => 'text/csv; charset=UTF-8', 'Cache-Control' => 'no-store']);
    }

    private function dates(Request $request): array
    {
        $now = CarbonImmutable::now(self::ZONE);
        $data = $request->validate([
            'from' => 'required_with:to|date_format:Y-m-d',
            'to' => 'required_with:from|date_format:Y-m-d|after_or_equal:from',
        ]);
        return [$data['from'] ?? $now->subDays(6)->toDateString(), $data['to'] ?? $now->toDateString()];
    }

    private function orders(string $from, string $to)
    {
        [$first, $until] = self::bounds($from, $to);
        return Order::where('created_at', '>=', $first)->where('created_at', '<', $until);
    }
}
