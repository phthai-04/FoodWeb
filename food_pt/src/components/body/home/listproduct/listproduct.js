import ProductCard from './productcard/productcard';

export default function ListProduct({ products, categories }) {
    if (!products.length) return null;
    const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));

    return (
        <div className="menu-grid">
            {products.map((product) => (
                <ProductCard key={product.id} product={product}
                    categoryName={product.category?.name ?? categoryNames.get(product.category_id)} />
            ))}
        </div>
    );
}
