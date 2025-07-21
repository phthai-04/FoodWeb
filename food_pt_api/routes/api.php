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

Route::get('/categories',[CategoryController::class,'index']);
Route::get('/products',[ProductController::class,'index']);
Route::get('/products/{product}',[ProductController::class,'show']);
Route::get('/test', function () {
    return 'API ok';
});
Route::middleware('auth:sanctum')->group(function(){
    Route::get('/logout', [AuthController::class, 'logout']);
    // 
    Route::apiResource('carts', CartController::class);
    // 
    Route::post('/comments',[CommentController::class,'store']);
    // 
    
    Route::get('/vnpay/payment', [VNPayConTroller::class, 'createPayment'])->name('vnpay.payment');
    // 
    Route::get('/orders',[OrderController::class,'index']);
    Route::post('/orders',[OrderController::class,'store']);
    // 
    Route::get('/users/current',[UserController::class,'current']);
    
});
// 
Route::get('/vnpay/return', [VNPayConTroller::class, 'vnpayReturn'])->name('vnpay.return');
// 
Route::post('/login',[AuthController::class,'login']);
Route::post('/register',[AuthController::class,'register']);
// 
Route::get('/comments',[CommentController::class,'index']);

Route::get('/latlon',[DistanceController::class,'getLatLon']);
Route::get('/distance',[DistanceController::class,'getDistance']);
// 
