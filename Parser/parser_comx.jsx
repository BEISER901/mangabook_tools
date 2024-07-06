const antibotbrowser = require("antibotbrowser");
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://fxubdzuxpmhtkxfkalzg.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag')
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function updateProgress(progress){
	process.stdout.clearLine(0)
	process.stdout.cursorTo(0)
	process.stdout.write(progress)
}


const dGoto = (func) => {
	return async function goto(...args){
		updateProgress("Загрузка страницы: Обработка...")
		const rsp = await func.apply(null, args)
		console.log(rsp)
		updateProgress(`Загрузка страницы: Успешно! (Код: ${rsp.status()})`)
		return rsp
	}
}
const dDisableErrors = (func) => {
	if(Object.getPrototypeOf(func).constructor.name == "AsyncFunction"){
		return async (...args)=>{
			try {
				const _func = await func.apply(null, args)
				return _func
			}catch(e){
			}
		}
	}else{		
		return (...args)=>{
			try {
				const _func = func.apply(null, args)
				return _func
			}catch(e){
			}
		}
	}
} 
const dCatch = (func, end=true) => {
	if(Object.getPrototypeOf(func).constructor.name == "AsyncFunction"){
		const newFunc = async (...args)=>{
			const _log = console.log
			updateProgress(`${func?.name} (Async): Обработка...`)
			try {
				global.console.log = (...args) => {
					updateProgress(`${func?.name} (Async): ${args.join(' ')}`)
				}
				const _func = await func.apply(null, args)
				if(end)updateProgress(`${func?.name} (Async): Успешно!`)
				global.console.log=_log
				return _func
			}catch(e){
				updateProgress(`${func?.name} (Async): Функция завершилась с ошибкой, процесс продолжается. \n`)
				_log(e)
				global.console.log=_log
			}
		}
		Object.defineProperty(newFunc, "name", { value: func.name })
		return newFunc
	}else{		
		const newFunc = (...args) => {
			const _log = console.log
			updateProgress(`${func?.name}: Обработка...`)
			try {
				global.console.log = (...args) => {
					updateProgress(`${func?.name} (Async): ${args.join(' ')}`)
				}
				const _func = func.apply(null, args)
				if(end)updateProgress(`${func?.name}: Успешно!`)
				global.console.log=_log
				return _func
			}catch(e){
				updateProgress(`${func?.name}: Функция завершилась с ошибкой, процесс продолжается.\n`)
				_log(e)
				global.console.log=_log
			}
		}
		Object.defineProperty(newFunc, "name", { value: func.name })
		return newFunc
	}
}
 
const DonwloadAll = async (page) => {
	const countChapters = await page.evaluate(()=>document.querySelector('[data-tab="chapters"]').innerHTML.replace("Главы (", "").replace(")", ""))
	let chapters = []
	await page.evaluate(()=>document.querySelectorAll('.pagination__pages.cl__navigation')[0]?.querySelectorAll('*[href="#"]')?.[(document.querySelectorAll('.pagination__pages.cl__navigation')[0]?.querySelectorAll('*[href="#"]')?.length ?? 0) - 2]?.click())
    console.log(`Обработка...`);
    (async ()=>{
	    while(true){
			const downloadsButtons = await page.evaluate(()=>Array.from(document.querySelectorAll(".cl__itemAction.btn")))
	        for (let i = 0; i < downloadsButtons.length; i++) {
	            const chapter = await page.evaluate((index)=>{
	            	document.querySelectorAll(".cl__itemAction.btn")[index]?.click()
	        		return {href: document.querySelectorAll('.cl__itemAction.btn')[index].href, chapter: document.querySelectorAll(".comix__fullstory-chapters > *")[index].innerText}
	        	}, i)   
	    		await page.waitForResponse(response => {return response.url().includes(chapter.href)}, {timeout: 0})
	    		chapters.push(chapter.chapter)
	        }
	        if(countChapters == chapters.length){
	            break
	        }
	        const backButton = await page.$('.pagination__pages.cl__navigation > *[href="#"]:nth-child(1)')
	        backButton?.click()
	    }
	})();
    const callBack =  await (async ()=>{
    	while(true){
    		await delay(2000)
    		const countUploaded = dDisableErrors(fs.readdirSync)("./Parser/downloads/"+process.argv[2].split('/')[3].split("?")[0].split(".html#chapters")[0])?.filter(fileName=>!fileName.includes(".cbr.crdownload"))?.length
    		if(countUploaded == countChapters){
    			console.log(`${countUploaded}/${countChapters} (Clicked: ${chapters.length}) \n`)
    			return { chapters }
    		}
    		console.log(`${countUploaded}/${countChapters} (Clicked: ${chapters.length})`)
    	}
    })()
    return callBack
}

const setPathToDownloads = async (page, path) => {
	const client = await page.target().createCDPSession()
	await client.send('Page.setDownloadBehavior', {
	  behavior: 'allow',
	  downloadPath: path,
	})
} 

(
	async ()=>{
		const supabase = createClient('https://fxubdzuxpmhtkxfkalzg.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag')
		console.log("Started parse: " + process.argv[2])
		let browser;
		while(true){
			try{
				const antibrowser = await antibotbrowser.startbrowser();
				browser = await puppeteer.connect({browserWSEndpoint: antibrowser.websokcet, protocolTimeout: 0, timeout: 0});
				updateProgress("Подключение к браузеру прошло успешно! \n")
				break
			}
			catch(e){
				updateProgress("Повторная попытка подключиться к браузеру...")
			}
		}
		const page = await browser.newPage();

		await page.setViewport({width:1000, height:600})
		updateProgress("Загрузка страницы: Обработка...")
		const rsp = await page.goto(
						process.argv[2],
						{waitUntil: 'networkidle2', timeout: 0},
					)
		updateProgress(`Загрузка страницы: Успешно! (Код: ${rsp.status()})`)
		var imgSrc;
		while(true){
			updateProgress("Получение изображения обложки: Обработка...")
			imgSrc = await page.evaluate((supabase) => document.querySelector(".page__poster.img-wide > img")?.src)
			if(imgSrc){
				break
			}else{
				updateProgress("Получение изображения обложки: Не найдено, начало перезагрузки.")
				const pageTitle = await page.title()
				if(pageTitle == "404 Not Found"){
					updateProgress("Ошибка 404\n")
					await supabase.from('url_list').delete().eq('url', process.argv[2])
					try{await browser.close()}catch(e){}
					return
				}
				await page.reload({ waitUntil: "networkidle2" })
			}
		}
		updateProgress(`Получение изображения обложки: Успешно! (${imgSrc})\n`)
		
		console.log("\n")
		console.log("------Загрузка глав------\n")
		console.log("Установка пути к папке с загрузками:")
		await dCatch(setPathToDownloads)(page, "./Parser/downloads/"+process.argv[2].split('/')[3].split("?")[0].split(".html#chapters")[0])
		console.log("\n\nНачало загрузки:")
		const downloadAll = await dCatch(DonwloadAll, false)(page)
		console.log(downloadAll.chapters)
		console.log("\n\nОтправка глав в supabase:")
		const supObject = await page.evaluate((url, arrChapters) => {
			let description = document.head.querySelector('meta[property="og:description"]').content
			let title = document.querySelector(".page__header h1")?.innerText
			let lat_name = url.split('/')[3].split("?")[0].split(".html#chapters")[0]
			let type = "manga"
			let url_original = url
			let _in = Array.from(document.querySelectorAll('.page__list > li')).filter(el=>el.innerText.includes("Статус"))[0].innerText.split("\n")[1]
			let status_translation = "Закончен"
			let interpreter = "-"
			let chapter_titles = arrChapters?.chapters??[]
			let title_en = lat_name
			return ({ title, description, lat_name, url_original, type, in:_in, status_translation, interpreter, chapter_titles, title_en, changed: ((new Date()).toISOString()).toLocaleString('zh-TW') })
		}, process.argv[2], downloadAll)

		const { error } = await supabase.from('MangaList').insert(supObject)
		if(error){
			const data = await supabase.from('MangaList').update(supObject).eq("url_original", supObject.url_original)
		}
		
		console.log("\n")
		console.log("-----Загрузка изображения обложки-----\n")
		updateProgress("\n\nСтатус загрузки: установка события.")
		let isContinue = false
	  page.on('response', async (response) => {
	      const url = response.url();
				if (response.request().resourceType() == 'image' && url == imgSrc) {
					await response.buffer().then(async file => {
					    if (!fs.existsSync(__dirname + "/downloads/" + process.argv[2].split('/')[3].split("?")[0].split(".html#chapters")[0])){ 
						   fs.mkdirSync(__dirname + "/downloads/" + process.argv[2].split('/')[3].split("?")[0].split(".html#chapters")[0]);
					    }
					    const fileName = url.split('/').pop();
					    const filePath = dCatch(path.resolve)(__dirname + "/downloads/"+process.argv[2].split('/')[3].split("?")[0].split(".html#chapters")[0]+"/baner.jpg");
					    const writeStream = dCatch(fs.createWriteStream)(filePath);
					    await writeStream.write(file);
							isContinue = true
					});
				}
	    });
	    updateProgress("Статус загрузки: Загрузка страницы...")
		await page.reload({ waitUntil: ["networkidle2"] })
		while(true){
			if (isContinue) {
				updateProgress("Статус загрузки: Успешно!")
				break
			}
		}
		await supabase
			.from('url_list')
			.delete()
			.eq('url', process.argv[2])
		console.log("\nCompleated!")
		console.log("\n")
		try{
			await browser.close()
		}catch(e){}	
	}
)()