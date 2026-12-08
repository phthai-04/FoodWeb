const DateTimeConvert=(datetime)=>{
    const date = new Date(datetime);
    const formatted = date.toLocaleString('vi-VN').replace(',', '');
    return formatted;
}
const FormatMoney=(money)=>{
    const formatted = new Intl.NumberFormat('vi-VN').format(money);
    return formatted;
}
export function adminError(error, fallback) {
    const data = error.response?.data;
    return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
}

export {DateTimeConvert,FormatMoney};
