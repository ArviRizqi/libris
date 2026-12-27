<?php

return [
    'timezone' => 'Asia/Jakarta',
    'loan_days' => 14,
    'max_loans' => 3,
    'fine_per_day' => 1000,
    'admin_email' => env('ADMIN_EMAIL', 'admin@libris.test'),
    'admin_password' => env('ADMIN_PASSWORD'),
];
