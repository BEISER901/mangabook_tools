#!/bin/bash

supabase_name_list=$(curl --header "Apikey:eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag" "https://fxubdzuxpmhtkxfkalzg.supabase.co/rest/v1/MangaList?select=lat_name" | jq -r '.[].lat_name')

yandex_dir_list=$(curl -X GET --header 'Accept: application/json' --header 'Authorization: OAuth y0_AgAAAAB10S6gAADLWwAAAAEEIWEhAABsbovooS5LFKO4tvJ3F9303Bp_8A' 'https://cloud-api.yandex.net/v1/disk/resources?path=%2FManga' | jq -r '._embedded.items[].name')

for yandex_dir_name in $yandex_dir_list
do
have=false
for supabase_name in $supabase_name_list
do
if [ $yandex_dir_name = $supabase_name ]; then
have=true
fi
done
if ! $have ; then
echo "Найден несинхронизированный файл: $yandex_dir_name"
echo -n "Пропустить? [N/y] "
read skip
if [ "$skip" = "y" ]; then
echo "Пропущено..."
continue
fi

# -H "Authorization:Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag" 

echo -n "Напишите озоглавие:  "
read title
echo -n "Напишите описание:  "
read description
echo -n "Напишите тип: "
read type
echo -n "Напишите состояние тайтла: "
read in
echo -n "Вставте ссылку на оригинал: "
read url_original


curl -X POST "https://fxubdzuxpmhtkxfkalzg.supabase.co/rest/v1/MangaList?select=lat_name" -H "Content-Type: application/json" -d "{\"title\":\"$title\", \"description\":\"$description\", \"type\":\"$type\", \"url_original\":\"$url_original\", \"lat_name\":\"$yandex_dir_name\", \"in\":\"$in\"}" -H "Apikey:eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag" 
echo "Отправка прошла успешна."
fi
done
