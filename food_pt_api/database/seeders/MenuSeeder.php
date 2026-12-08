<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        $menu = [
            'Cơm & bún' => [
                ['Cơm gà xối mỡ', 55000, 10, 'Đùi gà da giòn, cơm vàng và dưa leo.'],
                ['Cơm tấm sườn nướng', 59000, 0, 'Sườn nướng thơm, cơm tấm và đồ chua.'],
                ['Cơm bò lúc lắc', 79000, 10, 'Bò áp chảo với ớt chuông và hành tây.'],
                ['Bún thịt nướng', 49000, 0, 'Bún tươi, thịt nướng, rau thơm và đậu phộng.'],
                ['Cơm gà teriyaki', 65000, 0, 'Gà sốt teriyaki ăn cùng cơm và rau.'],
            ],
            'Mì & phở' => [
                ['Mì Ý sốt bò bằm', 69000, 15, 'Mì Ý với sốt cà chua và bò bằm.', 'miy.png'],
                ['Mì Ý sốt kem nấm', 72000, 0, 'Mì sợi dài với nấm và sốt kem.'],
                ['Phở bò tái', 65000, 0, 'Bánh phở mềm, bò tái và nước dùng nóng.'],
                ['Mì xào hải sản', 75000, 10, 'Mì xào cùng tôm, mực và rau cải.'],
                ['Bún bò Huế', 62000, 0, 'Bún sợi to với bò và nước dùng vị sả.'],
            ],
            'Bánh mì & đồ ăn nhẹ' => [
                ['Bánh mì thịt nướng', 29000, 0, 'Bánh mì giòn, thịt nướng và đồ chua.', 'banhmi.png'],
                ['Bánh mì gà xé', 32000, 10, 'Bánh mì kẹp gà xé, dưa leo và rau thơm.'],
                ['Khoai tây chiên', 35000, 15, 'Khoai tây chiên vàng giòn.'],
                ['Gà viên giòn', 45000, 0, 'Gà viên chiên dùng cùng tương ớt.'],
                ['Salad rau củ', 49000, 10, 'Rau xanh, cà chua bi và sốt dầu giấm.'],
                ['Gỏi cuốn tôm', 39000, 0, 'Bánh tráng cuốn tôm, bún và rau thơm.'],
            ],
            'Đồ uống' => [
                ['Trà đào cam sả', 39000, 10, 'Trà đào với lát cam và sả.', 'tradao.png'],
                ['Trà tắc mật ong', 29000, 0, 'Trà tắc pha mật ong và đá.'],
                ['Cà phê sữa đá', 35000, 0, 'Cà phê phin pha sữa đặc.'],
                ['Trà sữa trân châu', 45000, 10, 'Trà sữa với trân châu đường đen.'],
                ['Nước ép cam', 42000, 0, 'Cam ép, phục vụ với đá.'],
                ['Sinh tố xoài', 49000, 0, 'Xoài xay mịn cùng sữa.'],
            ],
            'Tráng miệng' => [
                ['Bánh flan caramel', 25000, 0, 'Bánh flan trứng sữa với caramel.'],
                ['Sữa chua trái cây', 39000, 10, 'Sữa chua kèm trái cây cắt miếng.'],
                ['Chè khúc bạch', 35000, 0, 'Khúc bạch mềm, nhãn và hạnh nhân lát.'],
                ['Bánh mousse chocolate', 49000, 15, 'Mousse chocolate mềm với lớp bánh cacao.'],
            ],
        ];

        DB::transaction(function () use ($menu) {
            $now = now();
            foreach ($menu as $category => $products) {
                $categoryId = DB::table('categories')->where('name', $category)->value('id')
                    ?? DB::table('categories')->insertGetId([
                        'name' => $category,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                foreach ($products as $product) {
                    [$name, $price, $discount, $description] = $product;
                    if (DB::table('products')->where('name', $name)->exists()) {
                        continue;
                    }

                    DB::table('products')->insert([
                        'category_id' => $categoryId,
                        'name' => $name,
                        'price' => $price,
                        'discount_percent' => $discount,
                        'description' => $description,
                        'image' => isset($product[4]) ? '/images/product/'.$product[4] : null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        });

        $this->call(IngredientSeeder::class);
    }
}
