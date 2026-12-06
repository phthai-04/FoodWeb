const DateTimeConvert=(datetime)=>{
    const date = new Date(datetime);
    const formatted = date.toLocaleString('vi-VN').replace(',', '');
    return formatted;
}
const FormatMoney=(money)=>{
    const formatted = new Intl.NumberFormat('vi-VN').format(money);
    return formatted;
}
export {DateTimeConvert,FormatMoney};