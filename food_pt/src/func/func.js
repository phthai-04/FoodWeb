const priceCaculator=(price,discount_percent)=>{
    return price - discount_percent*price;
}
const formatCurrency=(number)=>{
return number.toLocaleString('vi-VN');
}

export {priceCaculator,formatCurrency};
