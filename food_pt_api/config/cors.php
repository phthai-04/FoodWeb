<?php

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [
        rtrim(env('FRONTEND_URL', 'http://localhost:3000'), '/'),
        rtrim(env('ADMIN_FRONTEND_URL', 'http://127.0.0.1:3001'), '/'),
        ...(env('APP_ENV') === 'local' ? ['http://localhost:3001', 'http://127.0.0.1:3001'] : []),
    ],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
