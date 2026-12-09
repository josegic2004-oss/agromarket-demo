FROM php:8.4-apache-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends mariadb-server libonig-dev \
    && docker-php-ext-install pdo_mysql mbstring \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/agromarket
ADD agromarket-source.tar.gz .
RUN cp -a public/. /var/www/html/ \
    && mv database/base-de-datos.sql ./ \
    && chmod +x start.sh

EXPOSE 10000
CMD ["./start.sh"]
