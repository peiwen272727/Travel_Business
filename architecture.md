# Nano Travel Planning 架构与设计

## 技术架构
采用平台React/Vite/Express/tRPC/Drizzle/MySQL模板，托管服务器和持久数据库。现有OAuth与用户同步保留，后台访问在每个受保护procedure校验站点role或服务端teamRole。shared/travel.ts统一表单schema、可选服务与示例预算计算，前端实时预览，后端重新计算后存入订单快照。server/inquiries.ts负责订单API与数据库操作。frontend以页面/共享站点组件分层，后台独立中文布局。公开内容使用可索引初始HTML和路由描述，后台和规划表个人资料不进入公开HTML。

## 已确认视觉方向
简洁、可信赖，面向家庭。使用现代旅行编辑风：自然大幅真实四川风景、暖白底、松绿文字、陶土橙CTA。拒绝夸张优惠、星级评价和未验证资质。版式以大幅视觉、两栏叙事和宽幅色块交错，而非整页卡片堆叠。

- 颜色：品牌松绿 #203E35，暖白 #F8F8F3，陶土橙 #D87951；柔和鼠尾草辅助色。
- 字体：DM Sans用于界面，Lora用于英文标题，中文使用系统无衬线。标题有温暖的编辑感，正文易读。
- 字标：小写nano搭配细致TRAVEL PLANNING说明，圆形山峰/路径线条标志；用Lucide Compass等矢量图标而非装饰性emoji。
- 特征：圆角照片、精细分隔线、编号行程、轻描边按钮、绿色服务摘要、单一橙色关键动作。
- 交互：清晰锚点与稳定URL，表单逐步配置，预算侧栏始终可见，移动端合理堆叠；轻微进入动画和hover移动，尊重减少动画偏好。
- 品牌定位：为海外家庭规划节奏舒适的四川旅行与长住。温暖、清楚、务实。
- 文案例：Sichuan, at your family's pace. / A little more time. A lot more Sichuan.

## 页面
/ 首页；/destinations 目的地；/journeys 线路；/long-stays 长住；/plan 配置与提交；/about 关于；/privacy 数据与联系说明；/travel-notes 旅行说明与资料来源；/admin 中文后台；/404。

## 边界与交付
报价为明确标注的示例USD预算，不能包装为供应商真实报价。Instagram/Facebook只能跳转客户提供且格式安全的资料；无企业账号不显示假链接。只提供联系入口，不冒称自动邮件通知。公开内容与图片来源在travel-notes页列出，上线前应确认素材商业许可。无正式公开域名时不编造canonical或sitemap绝对地址。项目默认只保存版本，不自动发布。
