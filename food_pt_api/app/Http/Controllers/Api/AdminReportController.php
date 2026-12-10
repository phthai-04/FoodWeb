<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AdminReportController extends Controller
{
    public const ZONE = 'Asia/Ho_Chi_Minh';
    public const COLLECTED_SQL = 'SUM(CASE WHEN state = 1 THEN product_amount + ship_fee ELSE 0 END) AS collected';

    public static function bounds(string $from, string $to): array
    {
        return [
            CarbonImmutable::parse($from, self::ZONE)->startOfDay()->setTimezone(config('app.timezone')),
            CarbonImmutable::parse($to, self::ZONE)->addDay()->startOfDay()->setTimezone(config('app.timezone')),
        ];
    }

    public function index(Request $request)
    {
        [$from, $to] = self::dates($request);
        $orders = self::orders($from, $to);

        return ['from' => $from, 'to' => $to, 'summary' => self::summary($orders), 'top' => self::top($orders)];
    }

    public static function top(Builder $orders): Collection
    {
        return DB::table('order_items')
            ->whereIn('order_id', (clone $orders)->where('fulfillment_status', 'delivered')->select('id'))
            ->selectRaw('product_name, SUM(quantity) as portions')->groupBy('product_name')
            ->orderByDesc('portions')->orderBy('product_name')->limit(8)->get();
    }

    public static function summary(Builder $orders): array
    {
        $totals = (clone $orders)->selectRaw(
            "COUNT(*) as placed, SUM(CASE WHEN fulfillment_status = 'delivered' THEN 1 ELSE 0 END) as delivered,
             SUM(CASE WHEN fulfillment_status = 'cancelled' THEN 1 ELSE 0 END) as cancelled"
        )->selectRaw(self::COLLECTED_SQL)->first();

        return array_map('intval', $totals->getAttributes());
    }

    public function export(Request $request)
    {
        [$from, $to] = self::dates($request);
        $filename = $from === null ? 'food-pt-toan-thoi-gian.csv' : "food-pt-$from-$to.csv";

        return response()->streamDownload(function () use ($from, $to) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Mã đơn', 'Ngày đặt', 'Tiến độ', 'Hình thức thanh toán', 'Đã thu tiền', 'Tổng tiền'], ',', '"', '');
            foreach (self::orders($from, $to)->lazyByIdDesc() as $order) {
                fputcsv($file, [
                    $order->id, $order->created_at->copy()->timezone(self::ZONE)->format('Y-m-d H:i'),
                    $order->fulfillment_status, $order->pay_method ? 'VNPay' : 'COD',
                    $order->state === 1 ? 'Có' : 'Chưa', $order->product_amount + $order->ship_fee,
                ], ',', '"', '');
            }
            fclose($file);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8', 'Cache-Control' => 'no-store']);
    }

    public static function dates(Request $request, string $defaultPeriod = 'custom'): array
    {
        $data = $request->validate([
            'period' => 'sometimes|in:day,month,quarter,year,all,custom',
            'date' => 'sometimes|date_format:Y-m-d',
            'from' => 'required_if:period,custom|required_with:to|date_format:Y-m-d',
            'to' => 'required_if:period,custom|required_with:from|date_format:Y-m-d|after_or_equal:from',
        ]);
        $period = $data['period'] ?? $defaultPeriod;
        if ($period === 'all') {
            return [null, null];
        }
        if ($period === 'custom') {
            $now = CarbonImmutable::now(self::ZONE);
            return [$data['from'] ?? $now->subDays(6)->toDateString(), $data['to'] ?? $now->toDateString()];
        }

        $date = CarbonImmutable::parse($data['date'] ?? 'today', self::ZONE);
        [$first, $last] = match ($period) {
            'month' => [$date->startOfMonth(), $date->endOfMonth()],
            'quarter' => [$date->startOfQuarter(), $date->endOfQuarter()],
            'year' => [$date->startOfYear(), $date->endOfYear()],
            default => [$date, $date],
        };

        return [$first->toDateString(), $last->toDateString()];
    }

    public static function orders(?string $from, ?string $to): Builder
    {
        $orders = Order::query();
        if ($from !== null && $to !== null) {
            [$first, $until] = self::bounds($from, $to);
            $orders->where('created_at', '>=', $first)->where('created_at', '<', $until);
        }

        return $orders;
    }
}
