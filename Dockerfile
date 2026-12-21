# Production Dockerfile for SNACKER (Laravel 13 + PHP 8.3)
# Uses official PHP 8.3 image directly (no mise/ubi dependency).
FROM php:8.3-cli-bookworm

# System libraries and PHP extensions required by Laravel, MySQL, SQLite & image uploads
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    unzip \
    libzip-dev \
    libsqlite3-dev \
    libpng-dev \
    libjpeg62-turbo-dev \
    libwebp-dev \
    libfreetype6-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j$(nproc) pdo_mysql pdo_sqlite gd zip bcmath opcache \
    && rm -rf /var/lib/apt/lists/*

# Install Composer 2
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Install PHP dependencies first for better Docker layer caching
COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-scripts \
    --prefer-dist \
    --optimize-autoloader

# Copy application source
COPY . .

# Finish Composer autoload & Laravel package discovery
RUN composer dump-autoload --optimize --no-dev \
    && mkdir -p storage/app/public/menus storage/app/public/qris storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache database \
    && chmod -R 775 storage bootstrap/cache database \
    && sed -i 's/\r$//' docker/start.sh \
    && chmod +x docker/start.sh

ENV APP_ENV=production \
    APP_DEBUG=false \
    PORT=8080

EXPOSE 8080

CMD ["/app/docker/start.sh"]
