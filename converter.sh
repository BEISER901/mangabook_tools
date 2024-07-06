#!/bin/bash

IFS=$'\n'

for dir in $(find "./Parser/downloads" -maxdepth 1 -mindepth 1 -type d)
do
echo "Обработка папки: $dir"
imgCount=0
count=0 
echo -ne "\033[1K\rУстановка файла подкачки..."
# sudo swapoff /swapfile
# sudo fallocate -l 20G /swapfile
# sudo chmod 600 /swapfile
# sudo mkswap /swapfile
# sudo swapon /swapfile 
free -m
echo -ne "\033[1K\rРаспаковка ZIP файлов..."
sudo mkdir "$dir"/manga
for file in "$dir"/*.cbr; do
    mv -- "$file" "${file%.cbr}.zip"
done
for zip in $(ls -v "$dir"/*.zip)
do
 	unzip -qq $zip -d "$dir"/$(printf "%06d\n" $count)
	rm $zip
	for f in $(ls -v "$dir"/$(printf "%06d\n" $count)/*) 
	do 
		sudo mv $f "$dir"/manga/"$(printf "%06d\n" $imgCount).${f##*.}"
		((imgCount+=1))
	done
	sudo rm -r "$dir"/$(printf "%06d\n" $count)
	((count+=1))
done

echo -ne "\033[1K\rКонвертация в PDF\n"
convert -density 300 -quality 100 $(ls  "$dir"/manga/* -v  | sort -n) "$dir"/manga.pdf | awk '{printf "\r\033[0K"} {printf $0}'

echo -ne "\033[1K\rКонвертация в EPub"

ebook-convert "$dir"/manga.pdf "$dir"/manga.epub --cover "$dir"/baner.jpg  --enable-heuristics

echo -ne "\033[1K\rУдаление оставшихся папок..."
sudo rm -r "$dir"/manga
echo -ne "\033[1K\rДобавление папки в папку yandex... \n"
xvfb-run -a --server-args="-screen 1 1280x800x24 -ac -nolisten tcp -dpi 96"  node --no-warnings "./Parser/yandex_upload.jsx" "$(basename $dir)"
rm -r ./Parser/downloads/*
echo -ne "Конвертация прошла успешно!\n"

done
