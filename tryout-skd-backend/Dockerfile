FROM php:8.2-cli

# Install dependency sistem & ekstensi PHP
RUN apt-get update && apt-get install -y \
    git curl zip unzip libpng-dev libonig-dev libxml2-dev libzip-dev default-mysql-client \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

# Copy semua file project
COPY . .

# Install package PHP (tanpa dev)
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Beri izin folder storage & cache
RUN chmod -R 775 storage bootstrap/cache

# Render otomatis pakai port dari env $PORT (default 8000)
EXPOSE 8000
CMD sh -c "php artisan migrate --force && php artisan serve --host=0.0.0.0 --port=${PORT:-8000}"
