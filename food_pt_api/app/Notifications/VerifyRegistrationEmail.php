<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;

class VerifyRegistrationEmail extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $signedRoute = URL::temporarySignedRoute('registration.verify', now()->addHour(), [
            'id' => $notifiable->id,
            'hash' => sha1($notifiable->email),
        ], absolute: false);
        $query = parse_url($signedRoute, PHP_URL_QUERY);
        $verifyUrl = rtrim(config('app.frontend_url'), '/').'/verify-email?'.$query;

        return (new MailMessage)
            ->subject('Xác minh email của bạn tại Food PT')
            ->greeting('Chào '.$notifiable->name.',')
            ->line('Mở liên kết dưới đây, rồi nhập mật khẩu bạn đã chọn để xác minh địa chỉ email.')
            ->action('Xác minh email', $verifyUrl)
            ->line('Liên kết có hiệu lực trong 1 giờ. Nếu bạn không đăng ký Food PT, hãy bỏ qua email này.');
    }
}
