<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\DistanceController;
use App\Http\Controllers\Api\VNPayConTroller;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\RegistrationController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Middleware\EnsureRegistrationComplete;
use App\Http\Middleware\RequireAdmin;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdminOrderController;
use App\Http\Controllers\Api\FulfillmentController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminProductController;
use App\Http\Controllers\Api\AdminIngredientController;
use App\Http\Controllers\Api\AdminPeopleController;
use App\Http\Controllers\Api\AdminReportController;
use App\Http\Controllers\Api\AdminReviewController;
use App\Http\Controllers\Api\StoreSettingsController;

Route::prefix('admin')->group(function () {
    Route::post('/login', [AdminController::class, 'login'])->middleware('throttle:8,1');
    Route::middleware(['auth:sanctum', RequireAdmin::class])->group(function () {
        Route::get('/current', [AdminController::class, 'current']);
        Route::get('/overview', [AdminController::class, 'overview']);
        Route::get('/overview/order-summary', [AdminController::class, 'orderSummary']);
        Route::get('/dashboard', [AdminController::class, 'dashboard'])->middleware(RequireAdmin::class.':reports');
        Route::middleware(RequireAdmin::class.':orders')->group(function () {
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/today-progress', [AdminOrderController::class, 'todayProgress']);
            Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
            Route::patch('/orders/{order}/status', [AdminOrderController::class, 'status']);
            Route::post('/orders/{order}/cash', [AdminOrderController::class, 'recordCash']);
            Route::post('/orders/{order}/reopen-delivery', [AdminOrderController::class, 'reopen']);
        });
        Route::middleware(RequireAdmin::class.':kitchen')->prefix('kitchen')->group(function () {
            Route::get('/orders', [FulfillmentController::class, 'kitchen']);
            Route::patch('/orders/{order}/status', [FulfillmentController::class, 'kitchenStatus'])->whereNumber('order');
        });
        Route::middleware(RequireAdmin::class.':delivery')->prefix('delivery')->group(function () {
            Route::get('/orders', [FulfillmentController::class, 'delivery']);
            Route::post('/orders/{order}/claim', [FulfillmentController::class, 'claim'])->whereNumber('order');
            Route::patch('/orders/{order}/status', [FulfillmentController::class, 'deliveryStatus'])->whereNumber('order');
            Route::post('/orders/{order}/cash', [FulfillmentController::class, 'deliveryCash'])->whereNumber('order');
        });
        Route::middleware(RequireAdmin::class.':catalog')->group(function () {
            Route::apiResource('categories', AdminCategoryController::class)->only(['store', 'update', 'destroy']);
            Route::apiResource('products', AdminProductController::class)->only(['index', 'store', 'update', 'destroy']);
            Route::get('/ingredients/options', [AdminIngredientController::class, 'options']);
            Route::apiResource('ingredients', AdminIngredientController::class)->only(['index', 'store', 'update', 'destroy']);
        });
        Route::get('/customers', [AdminPeopleController::class, 'customers'])->middleware(RequireAdmin::class.':customers');
        Route::middleware(RequireAdmin::class.':reviews')->group(function () {
            Route::get('/reviews', [AdminReviewController::class, 'index']);
            Route::patch('/reviews/{comment}', [AdminReviewController::class, 'update']);
        });
        Route::middleware(RequireAdmin::class.':reports')->group(function () {
            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::get('/reports/export', [AdminReportController::class, 'export']);
        });
        Route::middleware(RequireAdmin::class.':settings')->group(function () {
            Route::get('/settings', [StoreSettingsController::class, 'show']);
            Route::put('/settings', [StoreSettingsController::class, 'update']);
        });
        Route::middleware(RequireAdmin::class.':staff')->group(function () {
            Route::get('/staff', [AdminPeopleController::class, 'staff']);
            Route::post('/staff', [AdminPeopleController::class, 'createStaff']);
            Route::patch('/staff/{user}', [AdminPeopleController::class, 'updateStaff']);
        });
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::get('/categories',[CategoryController::class,'index']);
Route::get('/store-settings', [StoreSettingsController::class, 'show']);
Route::get('/products',[ProductController::class,'index']);
Route::get('/products/{product}',[ProductController::class,'show']);
Route::get('/test', function () {
    return 'API ok';
});
Route::middleware('auth:sanctum')->group(function(){
    Route::get('/logout', [AuthController::class, 'logout']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/users/current',[UserController::class,'current']);
    Route::put('/users/current/profile', [UserController::class, 'completeProfile']);

    Route::middleware(EnsureRegistrationComplete::class)->group(function () {
        Route::apiResource('carts', CartController::class);
        Route::post('/comments', [CommentController::class, 'store']);
        Route::get('/vnpay/payment', [VNPayConTroller::class, 'createPayment'])->name('vnpay.payment');
        Route::post('/vnpay/orders/{order}/check', [VNPayConTroller::class, 'checkPayment'])
            ->whereNumber('order')->middleware('throttle:6,1');
        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
    });
});
// 
Route::get('/vnpay/return', [VNPayConTroller::class, 'vnpayReturn'])->name('vnpay.return');
Route::get('/vnpay/ipn', [VNPayConTroller::class, 'ipn'])->name('vnpay.ipn');
// 
Route::post('/login',[AuthController::class,'login']);
Route::middleware('throttle:8,1')->group(function () {
    Route::post('/register', [RegistrationController::class, 'register']);
    Route::post('/auth/google/exchange', [GoogleAuthController::class, 'exchange']);
    Route::post('/register/resend', [RegistrationController::class, 'resend']);
    Route::post('/register/verify', [RegistrationController::class, 'verify'])
        ->middleware('signed:relative')->name('registration.verify');
});
// 
Route::get('/comments',[CommentController::class,'index']);

Route::get('/latlon',[DistanceController::class,'getLatLon']);
Route::get('/distance',[DistanceController::class,'getDistance']);
// 
