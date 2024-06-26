#!/bin/bash

IFS=$'\n'

for dir in $(find "./downloads" -maxdepth 1 -mindepth 1 -type d)
do
echo "Обработка папки: $dir"
count=0 
echo -ne "\033[1K\rУстановка файла подкачки..."
sudo swapoff /swapfile
sudo fallocate -l 20G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile 
free -m
echo -ne "\033[1K\rРаспаковка ZIP файлов..."
for zip in "$dir"/*.zip
do
 	unzip -qq $zip -d "$dir"/"$count"
	rm $zip
	((count+=1))
done

echo -ne "\033[1K\rКонвертация в PDF\n"

convert -density 300 -quality 100 $(ls "$dir"/*/*.{jpeg,png} -v) "$dir"/manga.pdf | awk '{printf "\r\033[0K"} {printf $0}'
echo "\n"

echo -ne "\033[1K\rКонвертация в EPub"

ebook-convert "$dir"/manga.pdf "$dir"/manga.epub --cover "$dir"/baner.jpg  --enable-heuristics
echo "\n"

echo -ne "\033[1K\rУдаление оставшихся папок..."
find "$dir" -maxdepth 1 -mindepth 1 -type d -exec rm -rf '{}' \;
echo  "Добавление папки в папку yandex... \n"
xvfb-run -a --server-args="-screen 1 1280x800x24 -ac -nolisten tcp -dpi 96"  node --no-warnings "./Parser/yandex_upload.jsx" "$(basename $dir)"
rm -r ./downloads/*
echo -ne "\033[1K\rКонвертация прошла успешно!"

done
