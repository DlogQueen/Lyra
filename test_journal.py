"""Run against an isolated Chromium profile with synthetic lessons only."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, tempfile

def run(path):
    with sync_playwright() as engine, tempfile.TemporaryDirectory() as tmp:
        browser = engine.chromium.launch()
        errors=[]
        def open_page():
            page=browser.new_page(viewport={'width':360,'height':780})
            page.set_default_timeout(4500)
            page.on('pageerror',lambda err: (errors.append(err),print(err)))
            page.goto(path.resolve().as_uri())
            return page
        page=open_page()
        phrase='testing offline 12345'
        def unlock(p=phrase):
            page.fill('#pass',p)
            page.click('#go')
        def teach(word,approve=True):
            page.once('dialog',lambda d:d.accept() if approve else d.dismiss())
            page.fill('#word',word)
            page.click('#nameIt button')
        page.fill('#again',phrase)
        unlock()
        page.wait_for_selector('#desk')
        assert page.evaluate('document.documentElement.scrollWidth<=360')
        teach('rainfall')
        page.wait_for_selector('#tag0:text("rainfall")')
        teach('refused',False)
        teach('moonlight')
        page.wait_for_selector('#tag0:text("moonlight")')
        assert page.locator('#log li').count()==2
        assert 'rainfall' not in page.evaluate('JSON.stringify(localStorage)')
        page.click('#lock')
        page.wait_for_selector('#go')
        unlock('wrong passphrase')
        page.wait_for_selector('#error:text("Wrong")')
        assert page.is_hidden('#desk')
        unlock()
        page.wait_for_selector('#desk')
        assert 'No failed' not in page.text_content('#audit')
        page.click('#ask')
        assert 'G0 predicted' in page.text_content('#why')
        page.click('summary:text("Lesson history")')
        with page.expect_download() as event:
            page.click('#save')
        backup=Path(tmp)/'test.json'
        event.value.save_as(backup)
        assert 'moonlight' not in backup.read_text()
        page=open_page()
        page.set_input_files('#file',backup)
        unlock()
        page.wait_for_selector('#tag0:text("moonlight")')
        assert page.locator('#log li').count()==2
        assert page.is_hidden('#recover')
        page.evaluate("Storage.prototype.setItem=()=>{throw Error('full')}")
        teach('lost')
        page.wait_for_selector('#reply:text("not saved")')
        assert page.text_content('#tag0')=='moonlight'
        assert not errors
        browser.close()
        print('Mobile layout, approval, correction, lock, failed access, recall, backup, restore and write failure passed')
if __name__=='__main__':
    run(Path(sys.argv[1]))
