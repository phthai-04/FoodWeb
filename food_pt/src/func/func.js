const priceCaculator=(price,discount_percent)=>{
    return Math.round(price * (100 - discount_percent) / 100);
}
const formatCurrency=(number)=>{
return number.toLocaleString('vi-VN');
}

const productImageUrl = (path) => {
    const imagePath = path?.trim() || '/images/product/banhmi.png';
    if (/^https?:\/\//i.test(imagePath)) return imagePath;
    const base = (process.env.REACT_APP_API_URL ?? '').replace(/\/+$/, '');
    return `${base}/${imagePath.replace(/^\/+/, '')}`;
};

export {priceCaculator,formatCurrency,productImageUrl};
