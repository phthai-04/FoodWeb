<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use App\Models\AddressFoodPt;

class DistanceController extends Controller
{

    public function getLatLon(Request $request){
        $response = Http::withHeaders([
            'User-Agent' => 'MyApp/1.0 (myemail@example.com)'
        ])->get('https://nominatim.openstreetmap.org/search', [
            'q' => $request->input('q'),
            'format' => 'json',
            'addressdetails' => 1,
            'limit' => 1,
        ]);
        return response()->json($response->json());

    }

    public function getDistance(Request $request)
    {
        $address_food_pt=AddressFoodPt::first();
        $start = $address_food_pt->address_map_code; // VD: 10.034830,105.768510
        $end = $request->query('user_address');     // VD: 10.029940,105.770843
        $key = '252fb0a1-5ca2-4da3-bc52-b9c83ed94369';

        $url = "https://graphhopper.com/api/1/route";
        $query = "point=$start&point=$end&vehicle=car&locale=vi&calc_points=false&key=$key";

        $response = Http::withHeaders([
            'User-Agent' => 'MyApp/1.0 (your@email.com)'
        ])->get("$url?$query");

        return response()->json($response->json());
    }



}
