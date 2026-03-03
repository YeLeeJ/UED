import schedule
import time
from upload import upload_xhs

def job():
    print("开始执行定时发布任务...")
    upload_xhs()

# 设定每天上午 10:30 执行
schedule.every().day.at("10:30").do(job)

# 设定每天下午 18:00 执行
# schedule.every().day.at("18:00").do(job)

# 测试模式：每 10 秒执行一次 (测试完请注释掉)
# schedule.every(10).seconds.do(job)

print("🚀 定时任务已启动，正在等待任务触发...")
print("请不要关闭此终端窗口。")

while True:
    schedule.run_pending()
    time.sleep(1)
