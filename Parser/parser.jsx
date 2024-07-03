const antibotbrowser = require("antibotbrowser");
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://fxubdzuxpmhtkxfkalzg.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4dWJkenV4cG1odGt4ZmthbHpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTQ2NTgwODEsImV4cCI6MjAzMDIzNDA4MX0.2XEXuMqJ0asVQgX6F6qHms6iCcaRH1HtNEtgdqk9Pag')
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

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
 
const mlAuth = async (page) => {
	const isLogin = await page.evaluate(() => document.getElementsByClassName("header__sign-in")[0]?true:false)
	const isAuto = await page.evaluate(() => document.querySelector("a.button.button_block.button_primary")?.innerText=="Продолжить как bondar-nikita"?true:false)
	if(isLogin && !isAuto){
		await page.evaluate(async () => {
			document.getElementsByClassName("header__sign-in")[0]?.click()
		})
		await page.waitForNavigation({
		  waitUntil: 'networkidle0'
		})
		await page.evaluate(async () => {
			document.getElementsByClassName("social-sign_fb")[0]?.click()
		})
		await page.waitForNavigation({
		  waitUntil: 'networkidle0'
		})
		await page.evaluate(async () => {
			if(document.getElementById("email")?.value){
				document.getElementById("email").value = "+77071911700"
				document.getElementById("pass").value = "2007qwer"
				document.getElementById("loginbutton").click()
			}
		})
	}
	if(isAuto){		
		await page.evaluate(async () => {
			document.querySelector("a.button.button_block.button_primary").click()
		})
		await page.waitForNavigation({
		  waitUntil: 'networkidle0'
		})
	}
}

const mlDonwloadAll = async (page) => {
	function delay(ms) {
	  return new Promise(resolve => setTimeout(resolve, ms))
	}
	await delay(1000)
	await page.evaluate(async () => {
		document.querySelectorAll('.tabs__item[data-key="chapters"]')[0].click()
		if(document.getElementsByClassName("team-list")[1]){
			document.getElementsByClassName("team-list")[1].childNodes[0]?.click()
		}
	})
	await delay(1000)
	await page.evaluate(()=>{
		let maxLengthPage = Math.max(
			document.body.scrollHeight, document.documentElement.scrollHeight,
			document.body.offsetHeight, document.documentElement.offsetHeight,
			document.body.clientHeight, document.documentElement.clientHeight
		  );
		let step = 1000;
		let jumpCounts = Math.ceil(maxLengthPage / step); let currentStep=0;
		let scrlBtn = document.querySelector('.media-chapters-list__scroller-top-button');
		let chapterSet = new Set(); let fAutoClick;
		let config = {
			needTom:false,
			startTom:1,
			startChapterNumber:0,
			endTom:1,
			endChapterNumber:0
		};
		
		CommitUserData();	
		
		function GetChapterObject(element)
		{
			let chapterHref = element.querySelector('.link-default').href;
			let hrefArray = chapterHref.split('/');
			let chapterNumber= parseFloat(hrefArray[hrefArray.length-1].substring(1));
			let chapterTom = parseFloat(hrefArray[hrefArray.length-2].substring(1));
			let chapterbtn = element.getElementsByClassName('media-chapter__icon media-chapter__icon_download tooltip')[0];
			return {chapterTom, chapterNumber, chapterbtn};
		}

		function ScrollDown()
		{
			return new Promise((resolve)=>
			{
				window.scrollBy(0, maxLengthPage);
				setTimeout(()=>{resolve();}, 500);
			});
		}
		async function CalculateMaxValueOfChapter()
		{
				let {chapterNumber, chapterTom}= GetChapterObject(document.querySelectorAll('.vue-recycle-scroller__item-view')[0]);
				if(chapterTom==1)
				{
					await ScrollDown();
						return new Promise((resolve)=>
						{
							let mass = [...document.querySelectorAll('.vue-recycle-scroller__item-view')];
							let maxValueOfTom = Math.max(...mass.map(element =>
								{
									let chapterHref = element.querySelector('.link-default').href;
									let hrefArray = chapterHref.split('/');
									return parseFloat(hrefArray[hrefArray.length-2].substring(1));
								}));
							let maxValueOfChapter = Math.max(...mass.map(element =>
								{
									let chapterHref = element.querySelector('.link-default').href;
									let hrefArray = chapterHref.split('/');
									return parseFloat(hrefArray[hrefArray.length-1].substring(1));
								}));
							resolve({endTom:maxValueOfTom, endChapterNumber: maxValueOfChapter});
							document.querySelector('.media-chapters-list__scroller-top-button')?.click();
						});
				}
				else return {endChapterNumber: chapterNumber, endTom: chapterTom};
		}

		function ReadChapters()
		{
			let chapterArray = [...document.querySelectorAll('.vue-recycle-scroller__item-view')];
			chapterArray.forEach(chapterSet.add, chapterSet);
			[...chapterSet].forEach(element=>{
				let oneObj =GetChapterObject(element);
				fAutoClick(oneObj);
			});
		}

		function GetParts(line)
		{
			if(line.includes('-'))
			{
				let mass =line.split('-');
				return mass;
			}
			else
			{
				return [line];
			}
		}

		function SecondStep(line)
		{
			let customObj={activeTom:false, tom:1, chNum:0};
			if(line.includes('/'))
			{
				let mass = line.split('/');
				customObj.activeTom=true;
				customObj.tom=parseFloat(mass[0]); 
				customObj.chNum=parseFloat(mass[1]);
			}
			else
			{
			   customObj.chNum=parseFloat(line);
			}
			return customObj;
		}
		async function CalculateEndValues()
		{
			let {endTom , endChapterNumber} = await CalculateMaxValueOfChapter();
			config.endTom = endTom;
			config.endChapterNumber = endChapterNumber;
		}
		async function CommitUserData()
		{	
			await CalculateEndValues();	
			fAutoClick = function(element){OnlyChaptersCheck(element);}; 
			StartMechanism();
		}

		function CheckChapters(element)
		{
			return (element.chapterNumber>=config.startChapterNumber && element.chapterNumber<=config.endChapterNumber);
		}

		function CheckToms(element)
		{
			if(element.chapterTom>config.startTom && element.chapterTom!=config.endTom && element.chapterTom<config.endTom)
			{
				return true;
			}
			else if(element.chapterTom==config.startTom)
			{
				if(element.chapterNumber>=config.startChapterNumber)
				return true;
			}
			if(element.chapterTom==config.endTom)
			{
				if(element.chapterNumber<=config.endChapterNumber)
				return true;
			}
			return false;
		}
		
		function FullCheck(element)
		{
			if(CheckToms(element))
			{
				element.chapterbtn?.click(); 
			}
		}

		function OnlyChaptersCheck(element)
		{
			if(CheckChapters(element))
			{
				element.chapterbtn?.click();
			}
		}

		function StartMechanism()
		{
			let intervalJump=setInterval(function()
			{
				ReadChapters();
				window.scrollBy(0,step);
				currentStep++;
				if(jumpCounts <= currentStep)
				{
					if(scrlBtn!=null)
					scrlBtn?.click();
					clearInterval(intervalJump);
				}
			}, 300);
		}
	})
}

const mlCheckTheDownload = async (page, browser) => {
	function delay(ms) {
	  return new Promise(resolve => setTimeout(resolve, ms))
	}
	while(true){
		const arrChaptersAsync = await page.evaluate(async () => {
			function delay(ms) {
			  return new Promise(resolve => setTimeout(resolve, ms))
			}
			let arrChilds = []
			let arrChildsComplete = []
			let scrlBtn = document.querySelector('.media-chapters-list__scroller-top-button');
			let maxLengthPage = Math.max(
				document.body.scrollHeight, document.documentElement.scrollHeight,
				document.body.offsetHeight, document.documentElement.offsetHeight,
				document.body.clientHeight, document.documentElement.clientHeight
			  );
			let step = 1000;
			let jumpCounts = Math.ceil(maxLengthPage / step); let currentStep=0;

			async function loop() {
			  while (true) {
			    /* code to wait on goes here (sync or async) */    
				window.scrollBy(0,step);
				currentStep++;
				document.querySelectorAll('.vue-recycle-scroller__item-view > .media-chapter').forEach(function(node) {
					if(!arrChilds.includes(node.innerText)){
						arrChilds.push(node.innerText)
					}
				})
				document.querySelectorAll('.vue-recycle-scroller__item-view:has([data-status="complete"])').forEach(function(node) {
					if(!arrChildsComplete.includes(node.innerText)){
						arrChildsComplete.push(node.innerText)
					}
				})
				if(jumpCounts <= currentStep)
				{
					window.scrollTo(0,-100)
					break;
				}
			    await delay(1000)
			  }
			}

			await loop()

			return {all: arrChilds, compleate: arrChildsComplete}
		})
		const arrChapters = await arrChaptersAsync
		const callbackAsync = await page.evaluate(async (arrChapters) => {
			function delay(ms) {
			  return new Promise(resolve => setTimeout(resolve, ms))
			}
			let scrlBtn = document.querySelector('.media-chapters-list__scroller-top-button');
			let maxLengthPage = Math.max(
				document.body.scrollHeight, document.documentElement.scrollHeight,
				document.body.offsetHeight, document.documentElement.offsetHeight,
				document.body.clientHeight, document.documentElement.clientHeight
			  );
			let step = 1000;
			let jumpCounts = Math.ceil(maxLengthPage / step); let currentStep=0;

			async function loop() {
			  while (true) {
				window.scrollBy(0,step);
				currentStep++;
				if(jumpCounts <= currentStep)
				{
					if(scrlBtn!=null)
					scrlBtn.click();
					break;
				}
				document.querySelectorAll('[data-status="error"]').forEach(function(node) {node.click()})
			    await delay(1000)
			  }
			}

			await loop()

			return {is_continue: arrChapters.all.length == arrChapters.compleate.length, all_length: arrChapters.all.length, compleated_length: arrChapters.compleate.length}
		}, arrChapters)
		const callback = await callbackAsync
		if(callback?.is_continue){
			updateProgress(`All chapters are uploaded: ${callback.all_length}/${callback.all_length} \n`)
			return arrChapters
		}
		updateProgress(`Now compleated: ${callback.compleated_length}/${callback.all_length}`)
	}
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
			imgSrc = await page.evaluate((supabase) => document.querySelector('.media-sidebar__cover > img')?.src)
			if(imgSrc){
				break
			}else{
				updateProgress("Получение изображения обложки: Не найдено, начало перезагрузки.")
				const pageTitle = await page.title()
				if(pageTitle == "Страница не найдена 404"){
					updateProgress("Ошибка 404\n")
					await supabase.from('url_list').delete().eq('url', process.argv[2])
					try{await browser.close()}catch(e){}
					return
				}
				await page.reload({ waitUntil: "networkidle2" })
			}
		}
		updateProgress(`Получение изображения обложки: Успешно! (${imgSrc})\n`)
		
		console.log("-------Аутефикация------- \n")
		await dCatch(mlAuth)(page)
		console.log("\n")
		console.log("------Загрузка глав------\n")
		console.log("Установка пути к папке с загрузками:")
		await dCatch(setPathToDownloads)(page, "./downloads/"+process.argv[2].split('/')[3].split("?")[0])
		console.log("\n\nНачало загрузки:")
		await dCatch(mlDonwloadAll)(page)
		console.log("\n\nПроверка загруженных глав:")
		const arrChapters = await dCatch(mlCheckTheDownload)(page, browser)
		console.log(arrChapters)
		console.log("\n\nОтправка глав в supabase:")
		const supObject = await page.evaluate((url, arrChapters) => {
			let description = document.querySelector('.media-description__text')?.innerText
			let title = document.querySelector('.media-name__main')?.innerText
			let lat_name = url.split('/')[3].split("?")[0]
			let type = "manga" 
			let url_original = url
			let _in = document.querySelectorAll('.media-info-list__value')?.[3]?.innerText
			let status_translation = document.querySelectorAll('.media-info-list__value')?.[4]?.innerText
			let interpreter = document.querySelector('.team-list-item.is-active > .text-truncate')?.innerText
			let chapter_titles = arrChapters?.compleate??[]
			let title_en = document.querySelector(".media-name__alt")?.innerText
			return ({ title, description, lat_name, url_original, type, in:_in, status_translation, interpreter, chapter_titles, title_en, changed: ((new Date()).toISOString()).toLocaleString('zh-TW') })
		}, process.argv[2], arrChapters)
		const {error} = await supabase.from('MangaList').upsert(supObject)
		console.log(error)
	await supabase.from('MangaList').update(supObject)
		console.log("\n")
		console.log("-----Загрузка изображения обложки-----\n")
		updateProgress("\n\nСтатус загрузки: установка события.")
		let isContinue = false
	    page.on('response', async (response) => {
	      const url = response.url();
			if (response.request().resourceType() === 'image' && url == imgSrc) {
				await response.buffer().then(async file => {
				    if (!fs.existsSync(__dirname + "/../downloads/" + process.argv[2].split('/')[3].split("?")[0])){ 
					   fs.mkdirSync(__dirname + "/../downloads/" + process.argv[2].split('/')[3].split("?")[0]);
				    }
				    const fileName = url.split('/').pop();
				    const filePath = dCatch(path.resolve)(__dirname, "./../downloads/"+process.argv[2].split('/')[3].split("?")[0]+"/baner.jpg");
				    const writeStream = dCatch(fs.createWriteStream)(filePath);
				    await writeStream.write(file);
					isContinue = true
				});
			}
	    });
	    updateProgress("Статус загрузки: Загрузка страницы...")
	    while(true){
		await page.goto(
			process.argv[2],
			{waitUntil: 'networkidle2'}
		)
		if (isContinue) {
			updateProgress("Статус загрузки: Успешно!")
			break
		}
		updateProgress("Статус загрузки: Изображение в папке не найдено, повторная итерация...")
		isLoading=true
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
