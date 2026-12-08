<?php

namespace Database\Seeders;

use App\Models\Ingredient;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class IngredientSeeder extends Seeder
{
    public function run(): void
    {
        $ingredients = [
            'Cơm' => '1F35A.png',
            'Cơm tấm' => '1F35A.png',
            'Thịt gà' => '1F357.png',
            'Dưa leo' => '1F952.png',
            'Thịt heo' => '1F969.png',
            'Sườn heo' => '1F969.png',
            'Cà rốt ngâm' => 'carrot.jpg',
            'Thịt bò' => '1F969.png',
            'Ớt chuông' => '1FAD1.png',
            'Hành tây' => 'onion.jpg',
            'Bún' => '1F35C.png',
            'Rau thơm' => '1F343.png',
            'Rau xanh' => '1F96C.png',
            'Đậu phộng' => '1F95C.png',
            'Sốt teriyaki' => '1F963.png',
            'Mì Ý' => '1F35D.png',
            'Cà chua' => 'tomato.jpg',
            'Nấm' => '1F344.png',
            'Kem sữa' => '1F95B.png',
            'Bánh phở' => '1F35C.png',
            'Nước dùng' => '1F963.png',
            'Mì sợi' => '1F35C.png',
            'Tôm' => '1F990.png',
            'Mực' => '1F991.png',
            'Sả' => '1F343.png',
            'Bánh mì' => '1F956.png',
            'Khoai tây' => '1F954.png',
            'Tương ớt' => '1F336.png',
            'Sốt dầu giấm' => '1F963.png',
            'Bánh tráng' => '1F35A.png',
            'Trà' => '1FAD6.png',
            'Đào' => '1F351.png',
            'Cam' => '1F34A.png',
            'Tắc' => '1F34A.png',
            'Mật ong' => '1F36F.png',
            'Cà phê' => '2615.png',
            'Sữa đặc' => '1F95B.png',
            'Sữa' => '1F95B.png',
            'Trân châu đường đen' => '1F9CB.png',
            'Xoài' => '1F96D.png',
            'Trứng' => '1F95A.png',
            'Caramel' => '1F36E.png',
            'Sữa chua' => '1F963.png',
            'Trái cây' => '1F353.png',
            'Nhãn' => '1F963.png',
            'Hạnh nhân' => '1F963.png',
            'Chocolate' => '1F36B.png',
            'Cacao' => '1F36B.png',
        ];

        $recipes = [
            'Cơm gà xối mỡ' => ['Thịt gà', 'Cơm', 'Dưa leo'],
            'Cơm tấm sườn nướng' => ['Sườn heo', 'Cơm tấm', 'Cà rốt ngâm'],
            'Cơm bò lúc lắc' => ['Thịt bò', 'Cơm', 'Ớt chuông', 'Hành tây'],
            'Bún thịt nướng' => ['Bún', 'Thịt heo', 'Rau thơm', 'Đậu phộng'],
            'Cơm gà teriyaki' => ['Thịt gà', 'Cơm', 'Sốt teriyaki', 'Rau xanh'],
            'Mì Ý sốt bò bằm' => ['Mì Ý', 'Thịt bò', 'Cà chua'],
            'Mì Ý sốt kem nấm' => ['Mì Ý', 'Nấm', 'Kem sữa'],
            'Phở bò tái' => ['Bánh phở', 'Thịt bò', 'Nước dùng'],
            'Mì xào hải sản' => ['Mì sợi', 'Tôm', 'Mực', 'Rau xanh'],
            'Bún bò Huế' => ['Bún', 'Thịt bò', 'Nước dùng', 'Sả'],
            'Bánh mì thịt nướng' => ['Bánh mì', 'Thịt heo', 'Cà rốt ngâm'],
            'Bánh mì gà xé' => ['Bánh mì', 'Thịt gà', 'Dưa leo', 'Rau thơm'],
            'Khoai tây chiên' => ['Khoai tây'],
            'Gà viên giòn' => ['Thịt gà', 'Tương ớt'],
            'Salad rau củ' => ['Rau xanh', 'Cà chua', 'Sốt dầu giấm'],
            'Gỏi cuốn tôm' => ['Bánh tráng', 'Tôm', 'Bún', 'Rau thơm'],
            'Trà đào cam sả' => ['Trà', 'Đào', 'Cam', 'Sả'],
            'Trà tắc mật ong' => ['Trà', 'Tắc', 'Mật ong'],
            'Cà phê sữa đá' => ['Cà phê', 'Sữa đặc'],
            'Trà sữa trân châu' => ['Trà', 'Sữa', 'Trân châu đường đen'],
            'Nước ép cam' => ['Cam'],
            'Sinh tố xoài' => ['Xoài', 'Sữa'],
            'Bánh flan caramel' => ['Trứng', 'Sữa', 'Caramel'],
            'Sữa chua trái cây' => ['Sữa chua', 'Trái cây'],
            'Chè khúc bạch' => ['Sữa', 'Nhãn', 'Hạnh nhân'],
            'Bánh mousse chocolate' => ['Chocolate', 'Kem sữa', 'Cacao'],
        ];

        $photoCredits = [
            'tomato.jpg' => ['Renee Comet / National Cancer Institute (phạm vi công cộng)', 'https://commons.wikimedia.org/wiki/File:Tomato_(1).jpg'],
            'onion.jpg' => ['Rfc1394 (phạm vi công cộng)', 'https://commons.wikimedia.org/wiki/File:Onions_700x530.jpg'],
            'carrot.jpg' => ['Ranjithkumar Murugesan (CC0 1.0)', 'https://commons.wikimedia.org/wiki/File:CARROT.jpg'],
        ];

        DB::transaction(function () use ($ingredients, $recipes, $photoCredits) {
            $ids = [];
            foreach ($ingredients as $name => $file) {
                $image = '/images/ingredients/'.$file;
                if (!is_file(public_path(ltrim($image, '/')))) {
                    $image = null;
                }
                [$credit, $source] = $photoCredits[$file] ?? ['OpenMoji (CC BY-SA 4.0)', 'https://openmoji.org/'];
                $imageData = [
                    'image' => $image,
                    'image_credit' => $image ? $credit : null,
                    'image_source' => $image ? $source : null,
                ];
                $ingredient = Ingredient::firstOrCreate(['slug' => Str::slug($name)], ['name' => $name] + $imageData);
                if (!$ingredient->image && $image) {
                    $ingredient->update($imageData);
                }
                $ids[$name] = $ingredient->id;
            }

            $products = Product::whereIn('name', array_keys($recipes))->get(['id', 'name']);
            foreach ($products as $product) {
                $links = [];
                foreach ($recipes[$product->name] as $index => $name) {
                    $links[$ids[$name]] = ['position' => $index];
                }
                $product->ingredients()->syncWithoutDetaching($links);
            }
        });
    }
}
