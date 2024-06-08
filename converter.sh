#!/bin/bash

IFS=$'\n'

for dir in $(find "./downloads" -maxdepth 1 -mindepth 1 -type d)
do
echo "Обработка папки: $dir"
count=0 

echo -ne "\033[1K\rРаспаковка ZIP файлов..."
for zip in "$dir"/*.zip
do
 	unzip -qq $zip -d "$dir"/"$count"
	rm $zip
	((count+=1))
done

echo -ne "\033[1K\rКонвертация в PDF"
convert -density 300 -quality 100 $(ls "$dir"/*/*.{jpeg,png} -v) "$dir"/manga.pdf

echo -ne "\033[1K\rКонвертация в EPub"
ebook-convert "$dir"/manga.pdf "$dir"/manga.epub --cover "$dir"/baner.jpg  --enable-heuristics

echo -ne "\033[1K\rУдаление оставшихся папок..."
find "$dir" -maxdepth 1 -mindepth 1 -type d -exec rm -rf '{}' \;
echo -ne "\033[1K\rДобавление папок в папку yandex..."
mv "$dir" "./yandex/Manga/$(basename $dir)"
echo -ne "\033[1K\rКонвертация прошла успешно!"

done
