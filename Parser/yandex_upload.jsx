const antibotbrowser = require("antibotbrowser");
const puppeteer = require('puppeteer');
const fs = require('fs');


function updateProgress(progress){
	process.stdout.clearLine(0)
	process.stdout.cursorTo(0)
	process.stdout.write(progress)
}

function delay(ms) {
	return new Promise(resolve => setTimeout(resolve, ms))
}

const dCatch = (func, end=false) => {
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
				return _func
			}catch(e){
				updateProgress(`${func?.name} (Async): Функция завершилась с ошибкой, процесс продолжается. \n`)
				_log(e)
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
				return _func
			}catch(e){
				updateProgress(`${func?.name}: Функция завершилась с ошибкой, процесс продолжается.\n`)
				_log(e)
			}
		}
		Object.defineProperty(newFunc, "name", { value: func.name })
		return newFunc
	}
}

async function autoScroll(page){
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            var totalHeight = 0;
            var distance = 100;
            var timer = setInterval(() => {
                var scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if(totalHeight >= scrollHeight - window.innerHeight){
                    clearInterval(timer);
                    resolve();
                }
            }, 100);
        });
    });
}


const makeDir = async (page, folderName) => {
	let mkDirResponce = null
	console.log(`Создание папки...`)
	await page.waitForResponse(response =>
	  response.url().includes('https://yastatic.net/s3/disk/_/_aMfQsj671hYCvH-RraJjXw5kHu8.svg')
	)
	await page.waitForSelector(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")
	await page.evaluate(()=>{
		document.querySelectorAll(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")[1].click()
		document.querySelector('.create-resource-popup-with-anchor__create-items [aria-label="Папку"]').click();
	})
	await delay(5000)
	await page.keyboard.type(folderName)
    page.keyboard.press('Enter')
    mkDirResponce = await page.waitForResponse(response =>
	  response.url().includes('https://disk.yandex.kz/models-v2?m=mpfs/mkdir')
	)

	if(mkDirResponce.status() == "200"){
		console.log(`Успешно! (${mkDirResponce.status()}) \n`)
	}

	console.log(`Папка существует удаление... (${mkDirResponce.status()})`)


	await page.evaluate(()=>document.querySelector(".dialog__close").click())

	autoScroll(page)

	await page.waitForSelector(`.listing__items > div:has([aria-label="${folderName}"])`)
	const folder = await page.$(`.listing__items > div:has([aria-label="${folderName}"])`);
	await folder.click({
	  button: 'right',
	});
	const bDelete = await page.$(".resources-actions-popup__action_type_delete");
	await bDelete.click()

	console.log(`Создание папки...`)
	await page.waitForSelector(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")
	await page.evaluate(()=>{
		document.querySelectorAll(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")[1].click()
		document.querySelector('.create-resource-popup-with-anchor__create-items [aria-label="Папку"]').click();
	})
	await delay(5000)
	await page.keyboard.type(folderName)
    page.keyboard.press('Enter')
    mkDirResponce = await page.waitForResponse(response =>
	  response.url().includes('https://disk.yandex.kz/models-v2?m=mpfs/mkdir')
	)
	console.log(`Успешно! (${mkDirResponce.status()}) \n`)
}

const navigateToFolder = async (page, folderName) => {
	const url = await page.url()
	await page.goto(url+"/"+folderName, {waitUntil: 'domcontentloaded', timeout: 0},)
}
	
const uploadFilesFromFolder = async (page, pathFolder, attempt=0) => {
	await delay(20000)
	const elementHandle = await page.$(".upload-button__attach");
	await elementHandle.uploadFile(fs.readdirSync(pathFolder).map(file=>pathFolder+"/"+file))
	while(true){
		await page.waitForSelector(".uploader-progress__progress-primary", {timeout: 0})
		const progress = await page.evaluate(()=>document.querySelector(".uploader-progress__progress-primary").innerText)
		if(progress){		
			console.log(`${progress} (${attempt})`)
		} else {
			console.log(`Проверка статуса загрузки... (${attempt})`)
		}
		if(progress == "Все файлы загружены"){
			break
		}
		if(progress == "Загрузка остановлена"){
			const errors = Array.from(document.querySelectorAll(".upload-listing > .listing__items > div:has(span.upload-item-state_error)")).map(el=>({fileName: el.querySelector("span.clamped-text").innerText, error: el.querySelector("span.upload-item-state_error").innerText}))
			const uncorrectedErrors = errors.map(error=>{
				if(document.querySelector(".upload-notification__button_action_do-not-upload")?.click){
					document.querySelector(".upload-notification__button_action_do-not-upload")?.click()
				}else{
					return error
				}
			})
			if((uncorrectedErrors??[]).length > 0){
				await navigateToFolder(page, pathFolder)
				await uploadFilesFromFolder(page, pathFolder, attempt+1)
			}
		}
		await delay(1000)
	}
}

(
	async ()=>{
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
						"https://disk.yandex.kz/client/disk/Manga",
                        {waitUntil: 'domcontentloaded', timeout: 0},
					)
		updateProgress(`Загрузка страницы: Успешно! (Код: ${rsp.status()})`)
		
		updateProgress("----Загрузка файлов----")
		await dCatch(makeDir, false)(page, process.argv[2])
		await dCatch(navigateToFolder)(page, process.argv[2])
		await dCatch(uploadFilesFromFolder, false)(page, __dirname + "/../downloads/" + process.argv[2])
		try{
			await browser.close()
		}catch(e){
		}
	}
)()

