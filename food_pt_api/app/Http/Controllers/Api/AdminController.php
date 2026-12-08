<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Category;
use App\Models\Ingredient;
use App\Models\User;
use App\Support\AdminAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email|max:254',
            'password' => 'required|string|max:255',
        ]);
        $user = User::where('email', strtolower($data['email']))->first();
        abort_unless($user && Hash::check($data['password'], $user->password) && $user->is_admin,
            401, 'Email hoặc mật khẩu quản trị không hợp lệ.');

        return response()->json([
            'token' => $user->createToken('admin', ['admin'], now()->addHours(8))->plainTextToken,
        ])->header('Cache-Control', 'no-store');
    }

    public function current(Request $request)
    {
        $user = $request->user();
        return response()->json($user->only(['id', 'name', 'email']) + [
            'role' => AdminAccess::role($user),
            'permissions' => AdminAccess::permissions($user),
        ]);
    }

    public function overview(Request $request)
    {
        $permissions = AdminAccess::permissions($request->user());
        $data = [];
        if (in_array('orders', $permissions, true) || in_array('reports', $permissions, true)) {
            $date = now(AdminReportController::ZONE)->toDateString();
            [$from, $until] = AdminReportController::bounds($date, $date);
            $data['queue'] = Order::whereIn('fulfillment_status', ['pending', 'confirmed', 'preparing', 'delivering'])
                ->selectRaw('fulfillment_status, COUNT(*) AS total')->groupBy('fulfillment_status')
                ->pluck('total', 'fulfillment_status');
            $data['collected'] = (int) Order::where('state', 1)->where('created_at', '>=', $from)->where('created_at', '<', $until)
                ->selectRaw('SUM(product_amount + ship_fee) AS total')->value('total');
        }
        if (in_array('orders', $permissions, true)) {
            $data['recent_orders'] = Order::with('user:id,name')->latest('id')->limit(6)
                ->get(['id', 'user_id', 'fulfillment_status', 'product_amount', 'ship_fee', 'created_at']);
        }
        if (in_array('catalog', $permissions, true)) {
            $data['catalog'] = [
                'products' => Product::count(),
                'unavailable' => Product::where('is_available', false)->count(),
                'categories' => Category::count(),
                'ingredients' => Ingredient::count(),
            ];
        }
        return $data;
    }

    public function dashboard()
    {
        $now = now();
        $periods = [
            'today' => $now->copy()->startOfDay(),
            'thisWeek' => $now->copy()->startOfWeek(),
            'thisMonth' => $now->copy()->startOfMonth(),
            'allTime' => null,
        ];

        return response()->json(collect($periods)->map(function ($start) {
            $orders = Order::query()->when($start, fn ($query) => $query->where('created_at', '>=', $start));
            $totals = (clone $orders)->selectRaw(
                'COUNT(*) as total, SUM(CASE WHEN state = 1 THEN 1 ELSE 0 END) as paid, SUM(CASE WHEN state = 1 THEN product_amount + ship_fee ELSE 0 END) as revenue'
            )->first();
            $sales = DB::table('order_items')->whereIn('order_id', (clone $orders)->select('id'))
                ->selectRaw('product_name as foodName, SUM(quantity) as totalSold')->groupBy('product_name');

            return [
                'paidOrders' => (int) $totals->paid,
                'unpaidOrders' => (int) $totals->total - (int) $totals->paid,
                'revenue' => (int) $totals->revenue,
                'bestSellers' => (clone $sales)->orderByDesc('totalSold')->orderBy('foodName')->limit(3)->get(),
                'worstSellers' => $sales->orderBy('totalSold')->orderBy('foodName')->limit(3)->get(),
            ];
        }));
    }
}
