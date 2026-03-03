import os
import random
import time
from playwright.sync_api import sync_playwright

# 配置发布内容
# 在实际使用中，你可以让 AI 每天生成这些内容，或者从一个列表中读取
POST_CONFIG = {
    "image_path": "/Users/leej/Documents/trae_projects/x/image.jpg", # 替换为你的图片绝对路径
    "title": "这是自动发布的标题 " + time.strftime("%Y-%m-%d"),
    "content": "这是自动发布的正文内容。\n#小红书助手 #自动化 #Python\n记录生活，保持热爱！",
}

def upload_xhs():
    if not os.path.exists("state.json"):
        print("❌ 未找到登录信息，请先运行 login.py")
        return

    if not os.path.exists(POST_CONFIG["image_path"]):
        print(f"❌ 图片文件不存在: {POST_CONFIG['image_path']}")
        # 为了演示，如果没图片，我们就不继续了。
        # 你可以放一张测试图片到这个路径，或者修改上面的路径。
        return

    print(f"⏰ 开始执行发布任务: {time.strftime('%H:%M:%S')}")

    with sync_playwright() as p:
        try:
            # 加载登录状态
            browser = p.chromium.launch(headless=False) # 调试时设为 False，稳定后可设为 True
            context = browser.new_context(storage_state="state.json")
            page = context.new_page()

            # 1. 进入发布页面
            print("正在打开创作中心...")
            page.goto("https://creator.xiaohongshu.com/publish/publish")
            
            # 等待页面加载，检测是否需要重新登录
            time.sleep(5)
            if "login" in page.url:
                print("❌ Cookie 已失效，请重新运行 login.py")
                return

            # 2. 上传图片
            print("正在上传图片...")
            # 小红书上传按钮的 input 标签通常是 type="file"
            # 这里的 selector 可能随版本更新变化，如果不生效需要手动 F12 查看
            with page.expect_file_chooser() as fc_info:
                # 点击上传区域 (根据页面结构定位，通常是 '上传图文' 按钮或者 input)
                # 尝试直接定位 input[type=file]
                upload_input = page.locator("input[type='file']")
                if upload_input.count() > 0:
                    upload_input.set_input_files(POST_CONFIG["image_path"])
                else:
                    # 如果找不到 input，尝试点击上传按钮触发
                    page.click("div.upload-wrapper") # 这里的 selector 需要根据实际页面调整
                    file_chooser = fc_info.value
                    file_chooser.set_files(POST_CONFIG["image_path"])
            
            time.sleep(3) # 等待图片上传处理

            # 3. 填写标题
            print("正在填写标题...")
            title_input = page.locator("input[placeholder*='标题']") # 模糊匹配 placeholder
            if title_input.count() == 0:
                 # 备用选择器
                 title_input = page.locator(".c-input_inner") 
            title_input.fill(POST_CONFIG["title"])
            time.sleep(1)

            # 4. 填写正文
            print("正在填写正文...")
            content_input = page.locator("#post-textarea") # 常见的 ID，如果变了需要改
            if content_input.count() == 0:
                content_input = page.locator(".c-editor") # 备用 class
            content_input.fill(POST_CONFIG["content"])
            time.sleep(random.uniform(2, 5)) # 模拟真人思考停顿

            # 5. 点击发布
            print("准备发布...")
            submit_btn = page.locator("button.publishBtn") # 查找发布按钮
            if submit_btn.count() == 0:
                 submit_btn = page.locator("button:has-text('发布')")
            
            # ⚠️ 注意：为了防止误发，下面这行代码我先注释掉。
            # 测试没问题后，请取消注释。
            # submit_btn.click()
            
            print("✅ (模拟) 发布成功！(实际点击动作已注释，请在代码中取消注释以生效)")
            
            # 等待发布完成的提示
            time.sleep(5)

        except Exception as e:
            print(f"❌ 发布过程中出错: {e}")
            # 截图保存错误现场
            page.screenshot(path="error.png")
        finally:
            browser.close()

if __name__ == "__main__":
    # 为了测试，你需要先放一张图片到指定路径，或者修改 image_path
    upload_xhs()
