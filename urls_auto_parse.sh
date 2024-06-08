#!/bin/bash

IFS=$'\n'

while : true; do
	echo -ne "\033[1K\rПоиск новых ссылок..."
	supabase_url=$(curl -s --header "Apikey:eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag" "https://fxubdzuxpmhtkxfkalzg.supabase.co/rest/v1/url_list?select=url" | jq -r '.[].url')

	if [[ $(ls "./downloads/" | wc -l) -ge 2 ]]
	then
		echo -ne "\033[1K\rЛимит превышен начало конвертации.\n"
		./converter.sh
		echo "Все главы сконвертированы, продолжение парсинга."
	fi

	if [ "$supabase_url" != "" ]; then	
		echo -ne "\033[1K\r"
		for url in $supabase_url
		do
			xvfb-run -a --server-args="-screen 0 1280x800x24 -ac -nolisten tcp -dpi 96 +extension RANDR" node --no-warnings "./Parser/parser.jsx" "$url"
			if [[ $(ls "./downloads/" | wc -l | wc -l) -ge 2 ]]
			then
				echo  "Лимит превышен начало конвертации."
				./converter.sh
				echo "Все главы сконвертированы, продолжение парсинга."
			fi
		done
	fi
	sleep 5
done
