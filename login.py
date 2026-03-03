import json
import time
from playwright.sync_api import sync_playwright

def save_login_state():
    with sync_playwright() as p:
        # 启动浏览器（headless=False 表示你可以看到浏览器界面）
        browser = p.chromium.launch(headless=False)
        context = browser.new_context()
        page = context.new_page()

        print("正在打开小红书创作中心...")
        page.goto("https://creator.xiaohongshu.com/publish/publish")

        print("请在浏览器中扫码登录...")
        print("登录成功后，脚本会自动检测并保存 Cookie，请耐心等待...")

        # 循环检测是否登录成功（通过检测是否存在特定的发布按钮或头像元素）
        # 这里我们简单通过检测 URL 是否包含 publish 或等待用户手动确认
        try:
            # 等待直到用户登录并跳转到发布页面（通常登录后会停留在 publish 页面）
            # 我们给用户 60 秒时间扫码
            page.wait_for_url("**/publish/**", timeout=120000) 
            print("检测到登录成功！")
            
            # 等待几秒确保 Cookie 完全写入
            time.sleep(5)

            # 保存 storage state (包含 cookies 和 localStorage)
            context.storage_state(path="state.json")
            print("✅ 登录信息已保存到 state.json")
            print("现在你可以运行 upload.py 或 main.py 了。")

        except Exception as e:
            print(f"❌ 登录超时或失败: {e}")
        
        finally:
            browser.close()

if __name__ == "__main__":
    save_login_state()
