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

const dCatch = (func) => {
	if(Object.getPrototypeOf(func).constructor.name == "AsyncFunction"){
		return async (...args)=>{
			updateProgress(`${func?.name} (Async): Обработка...`)
			try {
				const _func = await func.apply(null, args)
				updateProgress(`${func?.name} (Async): Успешно!`)
				return _func
			}catch(e){
				updateProgress(`${func?.name} (Async): Функция завершилась с ошибкой, процесс продолжается.`)
				console.log(e)
			}
		}
	}else{		
		return (...args)=>{
			updateProgress(`${func?.name}: Обработка...`)
			try {
				const _func = func.apply(null, args)
				updateProgress(`${func?.name}: Успешно!`)
				return _func
			}catch(e){
				updateProgress(`${func?.name}: Функция завершилась с ошибкой, процесс продолжается.\n`)
				console.log(e)
			}
		}
	}
}

const uploadFilesFromFolder = async (page, pathFolder) => {
	await delay(20000)
        await Promise.all(fs.readdirSync(pathFolder).forEach(async file => {
	       const [fileChooser] = await Promise.all([
			page.waitForFileChooser(),
			page.click(".upload-button__attach")
		])
		await fileChooser.accept(['pathFolder+"/"+file'])
	}))
	while(true){
		await page.waitForSelector(".uploader-progress__progress-primary", {timeout: 0})
		const progress = await page.evaluate(()=>document.querySelector(".uploader-progress__progress-primary").innerText)
		if(progress){		
			updateProgress(progress)
		} else {
			updateProgress(`Проверка статуса загрузки...`)
		}
		if(progress == "Все файлы загружены"){
			break
		}
		await delay(1000)
	}
}

const navigateToFolder = async (page, folderName) => {
	await page.waitForSelector(`.listing__items > div:has([aria-label="${folderName}"])`)
	await page.click(`.listing__items > div:has([aria-label="${folderName}"])`, { clickCount: 2, delay: 100 })
}

const makeFolder = async (page, folderName) => {
	await delay(2000)
	const isFolderExists = await page.evaluate((folderName)=>{
		return document.querySelector(`.listing__items > div:has([aria-label="${folderName}"])`)?true:false
	}, folderName)
	if(isFolderExists){
		const folder = await page.$(`.listing__items > div:has([aria-label="${folderName}"])`);
		await folder.click({
		  button: 'right',
		});
		const bDelete = await page.$(".resources-actions-popup__action_type_delete");
		await bDelete.click()
		await delay(3000)
	}
	await page.waitForSelector(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")
	await page.evaluate(()=>{
		document.querySelectorAll(".LeftColumn__Buttons.Theme.Theme_color_ps-light.Theme_root_ps-light [type=button]")[1].click()
		document.querySelector('.create-resource-popup-with-anchor__create-items [aria-label="Папку"]').click();
	})
	await delay(10000)
    await page.keyboard.type(folderName, {delay: 50})
    page.keyboard.press('Enter')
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
		await dCatch(makeFolder)(page, process.argv[2])
		console.log("\n")
		await dCatch(navigateToFolder)(page, process.argv[2])
		console.log("\n")
		await dCatch(uploadFilesFromFolder)(page, __dirname + "/../downloads/" + process.argv[2])
		console.log("\n")
		try{
			await browser.close()
		}catch(e){
		}
	}
)()
