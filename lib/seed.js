export const defaultContactConfig = {
  headline: "Liên hệ & Trao đổi thông tin",
  subheadline: "Bạn có thắc mắc về đề thi trắc nghiệm, muốn chia sẻ tài liệu học tập, góp ý bài viết hay đề xuất hợp tác lập trình? Đừng ngần ngại để lại lời nhắn hoặc kết nối trực tiếp qua các kênh bên dưới!",
  statusText: "Đang trực tuyến",
  locationText: "GMT+7 (Việt Nam)",
  responseTime: "Mình thường xuyên kiểm tra hòm thư và sẽ nỗ lực phản hồi mọi tin nhắn của bạn trong vòng 2 đến 6 giờ làm việc.",
  channels: [
    {
      id: "email",
      title: "Email cá nhân & Quản trị",
      value: "pcrongvang@gmail.com",
      icon: "https://api.iconify.design/lucide/mail.svg?color=%238b5cf6",
      link: "mailto:pcrongvang@gmail.com",
      type: "email",
      subtitle: "Phản hồi qua hộp thư điện tử",
      allowCopy: true,
      enabled: true,
      actionOptions: {
        gmail: true,
        outlook: true,
        yahoo: true,
        mailApp: true,
        copyEmail: true,
      },
    },
    {
      id: "github",
      title: "GitHub / Mã nguồn mở",
      value: "truongblackoffice",
      icon: "https://api.iconify.design/simple-icons/github.svg?color=%23ffffff",
      link: "https://github.com/truongblackoffice",
      type: "link",
      subtitle: "Xem các dự án & repositories công khai",
      allowCopy: true,
      enabled: true,
      actionOptions: {
        openLink: true,
        copyValue: true,
        copyLink: true,
      },
    },
    {
      id: "zalo",
      title: "Zalo & Chat nhanh",
      value: "Nhắn tin qua Zalo",
      icon: "https://api.iconify.design/simple-icons/zalo.svg?color=%230068ff",
      link: "",
      type: "link",
      subtitle: "Trao đổi nhanh tài liệu & đề thi",
      allowCopy: false,
      enabled: true,
      actionOptions: {
        openLink: true,
        copyValue: false, // Tắt sao chép chữ "Nhắn tin qua Zalo"
        copyLink: true,
      },
    },
    {
      id: "facebook",
      title: "Facebook / Messenger",
      value: "Trang cá nhân",
      icon: "https://api.iconify.design/simple-icons/facebook.svg?color=%231877f2",
      link: "",
      type: "link",
      subtitle: "Nhắn tin trò chuyện trực tiếp",
      allowCopy: false,
      enabled: true,
      actionOptions: {
        openLink: true,
        copyValue: false, // Tắt sao chép chữ "Trang cá nhân"
        copyLink: true,
      },
    },
  ],
  faqs: [
    {
      id: "faq-1",
      question: "Nền tảng ôn thi trắc nghiệm có mất phí không?",
      answer: "Hoàn toàn miễn phí 100%! Bạn có thể thoải mái ôn tập từng câu kèm giải thích, làm bài thi thử bấm giờ, xem bảng xếp hạng và nhận chứng chỉ hoàn thành mà không phải trả bất kỳ chi phí nào.",
    },
    {
      id: "faq-2",
      question: "Trợ lý AI tạo đề thi hoạt động như thế nào?",
      answer: "Hệ thống tích hợp mô hình Google Gemini AI tiên tiến, có khả năng tự động đọc hiểu tài liệu Word (.docx), PowerPoint (.pptx), PDF để tạo hàng trăm câu hỏi trắc nghiệm chuẩn xác theo từng cấp độ khó.",
    },
    {
      id: "faq-3",
      question: "Tôi có thể đóng góp tài liệu hoặc câu hỏi không?",
      answer: "Rất hoan nghênh! Bạn có thể gửi thông tin qua biểu mẫu liên hệ ở trên hoặc email trực tiếp. Mình sẽ kiểm duyệt, gắn tag tên tác giả/người đóng góp và xuất bản lên kho tài liệu công khai.",
    },
    {
      id: "faq-4",
      question: "Sau bao lâu tôi sẽ nhận được email phản hồi?",
      answer: "Mọi tin nhắn gửi qua biểu mẫu đều được thông báo tức thì đến quản trị viên. Bạn sẽ nhận được email phản hồi chi tiết trong vòng 2 đến 6 giờ làm việc.",
    },
  ],
};

export const seedProfile = {
  name: "Nguyễn Mạnh Trường",
  title: "Lập trình viên & Người chia sẻ kiến thức",
  bio: "Chào mừng bạn đến với trang web cá nhân và không gian chia sẻ kiến thức của mình.",
  skills: [],
  experience: [],
  socials: { github: "", linkedin: "", email: "" },
  contactConfig: defaultContactConfig,
  site: {
    logoText: "<ManhTruong/>",
    siteName: "Nguyễn Mạnh Trường",
    tagline: "Hồ sơ cá nhân & Kho kiến thức",
  },
};

export const seedPosts = [
  {
    id: "antigravity-desktop-mac-guide",
    title: "Hướng Dẫn Cài Đặt Google Antigravity Desktop & Mac Chi Tiết Từ A Đến Z",
    slug: "huong-dan-cai-dat-google-antigravity-desktop-mac",
    excerpt: "Cẩm nang hướng dẫn từng bước tải về, cài đặt Google Antigravity Desktop trên macOS & Windows, xử lý cảnh báo bảo mật Gatekeeper, thiết lập Workspace và khai thác sức mạnh AI Agent từ Google DeepMind.",
    category: "Hướng dẫn",
    tags: ["Antigravity", "macOS", "Windows", "AI Agent", "Developer Tools", "Google DeepMind"],
    cover: "/images/blog/antigravity-cover.jpg",
    author: "Mạnh Trường (ADMIN)",
    readTime: "8 phút đọc",
    views: 86,
    membersOnly: false,
    published: true,
    createdAt: 1792558200000,
    content: `## 🚀 Giới Thiệu Google Antigravity Desktop 2.0

**Google Antigravity** là nền tảng phát triển phần mềm AI-First đột phá được phát triển bởi đội ngũ **Google DeepMind (Advanced Agentic Coding)**. Không chỉ đơn thuần là một công cụ hỗ trợ gợi ý code thông thường (như GitHub Copilot), Antigravity là một **Autonomous AI Pair Programmer** (Lập trình viên AI tự hành) có khả năng:

- 🧠 **Tự lập kế hoạch (Autonomous Planning):** Phân tích toàn bộ kiến trúc dự án và xây dựng lộ trình giải quyết bài toán phức tạp.
- 💻 **Thao tác Terminal & Hệ thống:** Tự động chạy lệnh cài đặt thư viện, build, kiểm thử, phân tích lỗi (diagnostics) và sửa lỗi trong môi trường sandbox an toàn.
- 🌐 **Tự động hóa trình duyệt (Browser Testing):** Trực tiếp mở trình duyệt web, tương tác với giao diện người dùng, kiểm tra DOM và ghi lại video kiểm thử.
- 🔌 **Hỗ trợ Model Context Protocol (MCP):** Mở rộng năng lực kết nối với cơ sở dữ liệu, tài liệu API, Cloud và hàng loạt dịch vụ ngoại vi.

![Giao diện tổng quan Google Antigravity Desktop](/images/blog/antigravity-cover.jpg)

Phiên bản **Antigravity Desktop 2.0** hoạt động độc lập (standalone desktop application) với giao diện trực quan, khung trò chuyện song song, quản lý nhiều Workspace cùng hệ thống giám sát tiến trình Agent chuyên sâu.

---

## 💻 Yêu Cầu Hệ Thống Khuyến Nghị

Trước khi tiến hành cài đặt, hãy đảm bảo thiết bị của bạn đáp ứng các tiêu chuẩn sau:

| Hệ điều hành | Phiên bản tối thiểu | Chip xử lý (CPU) | RAM khuyến nghị | Bộ nhớ trống |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | macOS Monterey (12.0+) | Apple Silicon (M1/M2/M3/M4) hoặc Intel 64-bit | 16 GB RAM (Tối thiểu 8 GB) | 5 GB SSD |
| **Windows** | Windows 10/11 (64-bit) | Intel Core i5/i7 thế hệ 10+ hoặc AMD Ryzen 5+ | 16 GB RAM (Tối thiểu 8 GB) | 5 GB SSD |
| **Linux** | Ubuntu 22.04 LTS / Debian 12 | x86_64 / ARM64 | 16 GB RAM | 5 GB SSD |

> 💡 **Khuyến nghị:** Đối với người dùng Mac, máy tính trang bị chip Apple Silicon (M-series) sẽ đem lại tốc độ phản hồi nhanh gấp 2.5 lần nhờ tận dụng bộ xử lý Neural Engine tối ưu hóa riêng cho các tác vụ AI.

---

## 📥 Bước 1: Tải Bản Cài Đặt Antigravity Chính Thức

Truy cập vào trang chủ chính thức của nền tảng tại địa chỉ:  
🔗 **[https://antigravity.google/download](https://antigravity.google/download)**

Tại mục tải xuống, bạn lựa chọn gói cài đặt phù hợp với thiết bị:
- **macOS (Apple Silicon - M1/M2/M3/M4):** Chọn tệp \`Antigravity-darwin-arm64.dmg\`.
- **macOS (Intel Core):** Chọn tệp \`Antigravity-darwin-x64.dmg\`.
- **Windows:** Chọn tệp \`Antigravity-Setup-win-x64.exe\`.

---

## 🍎 Bước 2: Hướng Dẫn Cài Đặt Trên macOS

Sau khi tải xong tệp \`.dmg\`:

1. Nhấp đúp vào tệp vừa tải về (ví dụ: \`Antigravity-darwin-arm64.dmg\`) để mở ổ đĩa ảo.
2. Cửa sổ cài đặt macOS sẽ xuất hiện với biểu tượng ứng dụng Antigravity và thư mục Applications.
3. Dùng chuột **kéo và thả (Drag & Drop)** biểu tượng **Antigravity.app** vào thư mục **Applications**.

![Kéo thả Antigravity vào Applications](/images/blog/antigravity-mac-install.jpg)

4. Chờ trong giây lát để hệ thống sao chép tệp nhị phân vào máy. Sau đó, bạn có thể nhấp chuột phải vào biểu tượng ổ đĩa trên Desktop/Finder và chọn **Eject** để tháo bộ cài.

---

## 🛡️ Bước 3: Xử Lý Cảnh Báo Bảo Mật Gatekeeper Trên macOS

Do Antigravity là ứng dụng phát triển công nghệ tiên tiến được tải trực tiếp ngoài Mac App Store, cơ chế bảo mật nghiêm ngặt **Gatekeeper** của macOS có thể hiển thị thông báo:
> *"Antigravity" was blocked from use because it is not from an identified developer.*  
> *(Ứng dụng bị chặn vì chưa được xác thực nhà phát triển App Store)*

Đừng lo lắng, bạn có thể cấp quyền khởi chạy rất dễ dàng theo 1 trong 2 cách sau:

### Cách 1: Xác nhận qua Cài đặt hệ thống (Khuyên dùng)
1. Mở menu Apple  ở góc trên bên trái màn hình ➔ Chọn **System Settings (Cài đặt hệ thống)**.
2. Tìm và chọn mục **Privacy & Security (Quyền riêng tư & Bảo mật)** ở danh sách bên trái.
3. Cuộn xuống phần **Security (Bảo mật)**, bạn sẽ thấy dòng thông báo ứng dụng Antigravity vừa bị chặn.
4. Bấm vào nút màu xanh **Open Anyway (Vẫn mở)**.

![Cấp quyền Open Anyway trong Privacy & Security](/images/blog/antigravity-mac-security.jpg)

5. Nhập mật khẩu máy Mac hoặc chạm vân tay Touch ID để xác nhận. Hộp thoại sẽ hỏi lại lần cuối, bạn chỉ cần chọn **Open** là ứng dụng sẽ khởi động ngay lập tức.

### Cách 2: Gỡ cờ cách ly (Quarantine) qua Terminal
Nếu bạn quen thuộc với dòng lệnh, hãy mở ứng dụng **Terminal** trên Mac và chạy lệnh sau:

\`\`\`bash
xattr -cr /Applications/Antigravity.app
\`\`\`

Lệnh trên sẽ xóa hoàn toàn thuộc tính kiểm soát cách ly của macOS, giúp Antigravity khởi động mượt mà mà không bao giờ hỏi lại.

---

## 🪟 Bước 4: Hướng Dẫn Cài Đặt Trên Windows

Đối với người dùng Windows:

1. Chạy tệp tin cài đặt \`Antigravity-Setup-win-x64.exe\`.
2. Nếu xuất hiện màn hình bảo vệ **Windows Protected Your PC (SmartScreen)**:
   - Bấm vào dòng chữ **More info** (Xem thêm thông tin).
   - Chọn **Run anyway** (Vẫn chạy).
3. Trình cài đặt sẽ tự động hoàn tất thiết lập và thêm lối tắt Antigravity ngoài màn hình Desktop.
4. *(Tùy chọn CLI)*: Mở PowerShell và kiểm tra công cụ dòng lệnh bằng cách gõ:
   \`\`\`powershell
   agy --version
   \`\`\`

---

## ⚙️ Bước 5: Khởi Động & Thiết Lập Workspace Đầu Tiên

Khi mở ứng dụng Antigravity Desktop lần đầu, bảng hướng dẫn thiết lập **Setup Your Workspace & Agent** sẽ xuất hiện:

![Thiết lập Workspace và cấu hình Agent trong Antigravity](/images/blog/antigravity-workspace-setup.jpg)

Các bước cấu hình cơ bản:
1. **Lựa chọn Mô hình AI (Gemini Model):**
   - **Gemini 2.0 Flash:** Tốc độ phản hồi cực nhanh, phù hợp cho việc gõ code, tìm kiếm lỗi và các tác vụ lặp lại thường ngày.
   - **Gemini 2.0 Pro:** Khả năng suy luận đa tầng chuyên sâu, lý tưởng cho việc tái cấu trúc hệ thống lớn (refactoring), thiết kế kiến trúc và giải quyết các bài toán logic phức tạp.
2. **Chọn thư mục dự án (Workspace Root Selection):**
   - Nhấn **Browse** và trỏ đến thư mục chứa mã nguồn dự án của bạn (ví dụ: \`d:\\web\` hoặc \`/Users/yourname/projects/my-app\`).
3. **Cấp quyền thực thi cho Agent (Agent Permissions):**
   - **Auto-execution Policy:** Cho phép Agent tự động chạy các lệnh an toàn (như git status, npm run, build test).
   - **Sandbox Mode (Môi trường cách ly):** Khuyến khích kích hoạt **ON** để đảm bảo Agent chỉ thao tác trong phạm vi dự án, không tác động đến các tệp nhạy cảm bên ngoài hệ thống.

Nhấn **Continue ➔** để bắt đầu bước vào không gian lập trình AI!

---

## ⌨️ Phím Tắt & Thao Tác Quyền Năng Cho Lập Trình Viên

Để đạt năng suất tối đa x10 lần khi lập trình cùng Antigravity, bạn hãy ghi nhớ các phím tắt thần thánh sau:

| Thao tác | Phím tắt macOS | Phím tắt Windows/Linux | Chức năng |
| :--- | :--- | :--- | :--- |
| **Antigravity Tab** | <kbd>Tab</kbd> | <kbd>Tab</kbd> | Tự động hoàn thành mã nguồn thông minh (Autocomplete & Supercomplete). |
| **Inline Code Command** | <kbd>⌘ + I</kbd> | <kbd>Ctrl + I</kbd> | Mở thanh lệnh AI ngay tại dòng code để tái cấu trúc, viết hàm hoặc fix bug. |
| **Mở Chat Agent** | <kbd>⌘ + L</kbd> | <kbd>Ctrl + L</kbd> | Bật/tắt thanh trò chuyện cặp đôi lập trình cùng AI. |
| **Gắn ngữ cảnh (@)** | <kbd>@</kbd> | <kbd>@</kbd> | Gõ \`@\` để đính kèm file, thư mục, rules hoặc terminal vào câu lệnh. |
| **Gọi lệnh nhanh (/)** | <kbd>/</kbd> | <kbd>/</kbd> | Gõ \`/\` để dùng các workflow chuyên biệt: \`/plan\`, \`/goal\`, \`/schedule\`. |

---

## 🎯 Tổng Kết

Việc làm chủ công cụ lập trình AI thế hệ mới như **Google Antigravity Desktop** trên macOS và Windows sẽ mở ra một kỷ nguyên mới trong phong cách làm việc của bạn: biến những ý tưởng phức tạp thành sản phẩm hoàn thiện chỉ trong vài phút thay vì hàng giờ lập trình thủ công.

Chúc các bạn cài đặt thành công và có những trải nghiệm thăng hoa cùng Antigravity! Nếu gặp bất kỳ vướng mắc nào trong quá trình cài đặt, đừng ngần ngại để lại bình luận ở phía dưới bài viết để được hỗ trợ giải đáp nhé.`
  },
  {
    id: "openai-codex-cli-guide",
    title: "OpenAI Codex Là Gì? Hướng Dẫn Cài Đặt Và Sử Dụng Codex CLI Từ Cơ Bản",
    slug: "huong-dan-cai-dat-su-dung-openai-codex-cli",
    excerpt: "Tìm hiểu Codex — trợ lý lập trình AI của OpenAI chạy ngay trong terminal: cách cài đặt trên macOS, Linux, Windows, đăng nhập bằng tài khoản ChatGPT, các chế độ phê duyệt & sandbox, file AGENTS.md và cấu hình cơ bản.",
    category: "Hướng dẫn",
    tags: ["Codex", "OpenAI", "AI Agent", "CLI", "Developer Tools"],
    cover: "",
    author: "Mạnh Trường (ADMIN)",
    readTime: "6 phút đọc",
    views: 0,
    membersOnly: false,
    published: true,
    createdAt: 1792559000000,
    content: `## 🤖 Codex là gì?

**Codex** là bộ công cụ lập trình AI (coding agent) của **OpenAI**. Thay vì chỉ gợi ý từng dòng code, Codex có thể đọc hiểu cả dự án, chỉnh sửa nhiều file, chạy lệnh trong terminal và kiểm tra kết quả theo yêu cầu bằng ngôn ngữ tự nhiên.

Hiện Codex có nhiều hình thức sử dụng, bạn chọn tùy thói quen làm việc:

| Hình thức | Dùng ở đâu | Phù hợp khi |
| :--- | :--- | :--- |
| **Codex CLI** | Terminal trên máy của bạn | Thích làm việc bằng dòng lệnh, muốn agent chạy cục bộ |
| **Codex trong IDE** | VS Code, Cursor, Windsurf | Muốn dùng ngay trong trình soạn thảo quen thuộc |
| **Codex App** | Ứng dụng desktop (chạy \`codex app\`) | Muốn giao diện đồ họa thay vì terminal |
| **Codex Web** | Trình duyệt tại chatgpt.com/codex | Muốn agent chạy trên đám mây, không cần cài đặt |

Bài này tập trung vào **Codex CLI** — bản mã nguồn mở, chạy cục bộ trên máy bạn.

---

## 📥 Cài đặt Codex CLI

Theo README chính thức của dự án (github.com/openai/codex), bạn cài bằng một trong các cách sau.

### macOS / Linux

\`\`\`bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
\`\`\`

### Windows (PowerShell)

\`\`\`powershell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
\`\`\`

### Cài qua npm hoặc Homebrew

Nếu bạn đã quen với các trình quản lý gói:

\`\`\`bash
# npm (cần Node.js)
npm install -g @openai/codex

# Homebrew (macOS)
brew install --cask codex
\`\`\`

> 💡 **Lưu ý:** Các lệnh cài đặt có thể thay đổi theo từng phiên bản. Nếu lệnh nào không chạy, hãy đối chiếu với README mới nhất tại trang GitHub của dự án.

Sau khi cài xong, kiểm tra bằng:

\`\`\`bash
codex --version
\`\`\`

---

## 🔐 Đăng nhập lần đầu

Mở terminal, di chuyển vào thư mục dự án của bạn rồi chạy:

\`\`\`bash
cd duong-dan/den/du-an
codex
\`\`\`

Lần chạy đầu tiên, Codex sẽ yêu cầu xác thực. Bạn có hai hướng chính:

1. **Đăng nhập bằng ChatGPT (Sign in with ChatGPT):** dùng chung gói ChatGPT bạn đang có. Đây là cách đơn giản nhất cho người dùng cá nhân.
2. **Dùng OpenAI API key:** phù hợp khi bạn muốn tính phí theo lượng dùng hoặc tích hợp vào script/CI.

> ⚠️ **Bảo mật:** Tuyệt đối không commit API key lên Git. Hãy lưu trong biến môi trường hoặc file cấu hình nằm ngoài kho mã nguồn.

---

## 🛡️ Sandbox và chế độ phê duyệt

Vì agent có thể chạy lệnh và sửa file, Codex có hai lớp kiểm soát an toàn mà bạn nên hiểu rõ:

### 1. Sandbox — agent được chạm vào đâu?
- **read-only:** chỉ được đọc, không được sửa.
- **workspace-write:** được sửa file trong thư mục dự án (thường là mặc định an toàn).
- **danger-full-access:** không giới hạn — chỉ dùng khi bạn thật sự hiểu rủi ro.

### 2. Approval — khi nào agent phải hỏi bạn?
- Chế độ **chặt**: hỏi xác nhận gần như mọi thao tác chạy lệnh hoặc sửa file.
- Chế độ **hỏi khi cần**: chỉ hỏi với thao tác có tác động lớn.
- Chế độ **không hỏi**: tự động thực thi — chỉ nên dùng trong môi trường tách biệt, đáng tin cậy.

Tên gọi chính xác của từng chế độ có thể khác nhau giữa các phiên bản, hãy chạy \`codex --help\` để xem danh sách tùy chọn hiện hành.

> 🔒 **Khuyến nghị:** Khi mới làm quen, hãy giữ sandbox ở mức ghi trong workspace và để Codex hỏi trước khi chạy lệnh quan trọng. Sau khi quen mới nới lỏng dần.

---

## 📝 AGENTS.md — "README dành cho AI"

**AGENTS.md** là file hướng dẫn đặt ở thư mục gốc dự án để nói cho agent biết cách làm việc với codebase của bạn. Codex tự động đọc file này.

Ví dụ nội dung:

\`\`\`markdown
# Hướng dẫn cho agent

## Lệnh thường dùng
- Cài đặt: npm install
- Chạy dev: npm run dev
- Kiểm tra build: npm run build

## Quy ước code
- Dùng JavaScript, không thêm TypeScript.
- Không hardcode email hay khóa bí mật trong file được Git theo dõi.
- Giữ nguyên các comment không liên quan đến thay đổi.
\`\`\`

Bạn có thể đặt thêm AGENTS.md trong các thư mục con để áp dụng quy tắc riêng cho từng phần của dự án.

---

## ⚙️ Cấu hình với config.toml

Cấu hình cá nhân của Codex nằm trong file \`config.toml\` ở thư mục cấu hình của người dùng (thường là \`~/.codex/config.toml\`). Tại đây bạn có thể thiết lập:

- Mô hình mặc định và mức độ suy luận.
- Mức sandbox và chế độ phê duyệt mặc định.
- Kết nối **MCP server** (Model Context Protocol) để mở rộng khả năng cho agent, ví dụ truy cập cơ sở dữ liệu hay tài liệu ngoài.

---

## 🚀 Một vài cách dùng thực tế

Sau khi vào phiên làm việc, bạn chỉ cần mô tả yêu cầu bằng tiếng Việt hoặc tiếng Anh:

\`\`\`text
Đọc cấu trúc dự án và giải thích cho tôi luồng đăng nhập.
\`\`\`

\`\`\`text
Thêm trang /contact với form gửi tin nhắn, rồi chạy build để kiểm tra lỗi.
\`\`\`

\`\`\`text
Tìm và sửa lỗi khiến trang bài viết bị hiển thị trống khi chưa đăng nhập.
\`\`\`

**Mẹo để có kết quả tốt hơn:**
1. Mô tả mục tiêu rõ ràng và giới hạn phạm vi thay đổi.
2. Cho agent biết cách kiểm tra (ví dụ: "chạy npm run build sau khi sửa").
3. Luôn xem lại diff trước khi commit — agent có thể sai.
4. Dùng Git: commit trước khi giao việc lớn để dễ hoàn tác.

---

## 🎯 Tổng kết

Codex CLI giúp bạn giao các tác vụ lập trình lặp đi lặp lại cho AI ngay trong terminal, trong khi vẫn kiểm soát được quyền hạn nhờ sandbox và cơ chế phê duyệt. Hãy bắt đầu từ một dự án nhỏ, đặt sẵn AGENTS.md và tăng dần mức tự động khi bạn đã tin tưởng cách agent làm việc.

Tài liệu tham khảo chính thức: kho mã nguồn **github.com/openai/codex** và trang **developers.openai.com/codex**.`
  }
];

export const seedDocuments = [
  {
    id: "doc-wireless-mobile-security-handbook",
    slug: "so-tay-an-toan-mang-khong-day-va-di-dong",
    title: "Sổ tay Ôn tập An toàn Mạng Không dây & Di động (WPA3, 5G & OWASP Mobile)",
    description:
      "Tài liệu tóm tắt trọng tâm chuẩn Wi-Fi IEEE 802.11 (so sánh WEP, WPA, WPA2, WPA3-SAE & PMF), phân tích tấn công KRACK / Evil Twin / Deauth, bảo mật định danh SUCI trên 5G và danh mục OWASP Mobile Top 10 phục vụ ôn thi trắc nghiệm.",
    category: "An toàn mạng không dây & di động",
    fileType: "PDF",
    size: "126 KB",
    version: "2.1",
    readTime: "6 phút đọc",
    author: "Nguyễn Mạnh Trường",
    tags: ["Wi-Fi Security", "WPA3", "5G SUCI", "OWASP Mobile", "Ôn thi"],
    fileUrl: "/docs/so-tay-an-toan-mang-khong-day-di-dong.pdf",
    attachments: [
      {
        id: "att-wireless-pdf",
        title: "Bản PDF Tóm tắt Ôn thi A4 — An toàn Mạng Không dây & Di động (v2.1)",
        fileUrl: "/docs/so-tay-an-toan-mang-khong-day-di-dong.pdf",
        fileType: "PDF",
        size: "126 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1798016400000,
    content: `## 📌 Tổng quan tài liệu

Bộ sổ tay này được biên soạn cô đọng dành riêng cho học phần **An toàn Mạng Không dây và Thiết bị Di động**, giúp học viên hệ thống hóa nhanh các giao thức mật mã, điểm yếu lịch sử và cơ chế phòng thủ hiện đại trước khi bước vào kỳ thi trắc nghiệm hoặc vấn đáp.

Nội dung bám sát 4 chuyên đề trọng tâm:
- Tiến hóa bảo mật mạng WLAN theo chuẩn **IEEE 802.11** (từ WEP, WPA, WPA2 đến WPA3).
- Cơ chế hoạt động và cách phòng chống các cuộc tấn công không dây phổ biến (**Evil Twin**, **Deauthentication**, **KRACK**).
- Kiến trúc xác thực thuê bao trên mạng di động **4G LTE (EPS-AKA)** so với **5G NR (5G-AKA & mã hóa định danh SUCI)**.
- Khung kiểm soát rủi ro bảo mật ứng dụng di động theo chuẩn **OWASP Mobile Top 10**.

---

## 📊 1. Bảng đối chiếu nhanh các thế hệ bảo mật Wi-Fi

| Chuẩn bảo mật | Mã hóa dữ liệu | Cơ chế xác thực & Toàn vẹn | Đặc điểm & Điểm yếu cần nhớ |
| :--- | :--- | :--- | :--- |
| **WEP** | RC4 (IV 24-bit) | CRC-32 (ICV tuyến tính) | IV quá ngắn gây lặp khóa nhanh; bị bẻ khóa hoàn toàn bởi tấn công thống kê FMS/PTW. |
| **WPA** | TKIP (RC4 cải tiến) | Michael (MIC 64-bit), IV 48-bit | Giải pháp vá tạm thời trên phần cứng cũ; hiện đã ngừng khuyến nghị sử dụng. |
| **WPA2** | AES-CCMP (128-bit) | 4-Way Handshake (PSK / 802.1X) | An toàn về thuật toán mã hóa nhưng dễ bị dò từ điển offline nếu mật khẩu yếu và lỗ hổng **KRACK**. |
| **WPA3** | AES-CCMP / GCMP-256 | **SAE (Dragonfly)** + PMF bắt buộc | Chống dò mật khẩu offline, đảm bảo **Forward Secrecy** và hỗ trợ OWE cho mạng Wi-Fi công cộng mở. |

---

## 🛡️ 2. Tóm tắt 3 dạng tấn công không dây thường gặp trong đề thi

1. **Deauthentication Attack (Tấn công ngắt kết nối):**
   - *Nguyên nhân:* Các khung quản lý (Management Frames) trong chuẩn 802.11 cũ không được mã hóa hay xác thực nguồn gửi.
   - *Khắc phục triệt để:* Bật chuẩn **IEEE 802.11w — Protected Management Frames (PMF)** (mặc định bắt buộc trên WPA3).
2. **KRACK (Key Reinstallation Attack):**
   - *Nguyên nhân:* Kẻ tấn công chặn và phát lại thông điệp thứ 3 trong quá trình *4-Way Handshake* của WPA2, ép thiết bị cài đặt lại khóa phiên PTK và đặt lại bộ đếm Nonce về \`0\`.
   - *Khắc phục:* Cập nhật bản vá hệ điều hành/firmware và chuyển sang **WPA3-SAE**.
3. **Evil Twin & Captive Portal giả mạo:**
   - *Nguyên nhân:* Phát sóng AP giả trùng tên SSID với mạng thật để đánh cắp thông tin đăng nhập.
   - *Khắc phục:* Triển khai **802.1X / EAP-TLS** (xác thực chứng chỉ số máy chủ RADIUS hai chiều) kết hợp hệ thống WIPS.

---

## 📱 3. Điểm khác biệt cốt lõi giữa bảo mật 4G LTE và 5G

> 💡 **Ghi nhớ nhanh khi làm trắc nghiệm:** Trên mạng 2G/3G/4G, định danh vĩnh viễn **IMSI** có thể bị lộ dưới dạng bản rõ khi thiết bị kết nối lần đầu — tạo điều kiện cho thiết bị giả trạm gốc (*IMSI Catcher / Stingray*) theo dõi vị trí. Sang **5G**, định danh gốc **SUPI** được mã hóa bất đối xứng (ECIES) ngay bên trong USIM thành **SUCI (Subscription Concealed Identifier)** trước khi truyền qua sóng vô tuyến.

Bạn có thể xem trực tiếp hoặc tải bản **PDF tóm tắt trình bày chuẩn A4** ở mục **Tệp tài liệu mẫu** ngay bên dưới để in ra ôn tập.`,
  },
  {
    id: "doc-oop-solid-design-patterns",
    slug: "cam-nang-oop-solid-va-design-patterns",
    title: "Cẩm nang Thiết kế Phần mềm Hướng đối tượng: SOLID, UML & 23 Design Patterns",
    description:
      "Hệ thống hóa 4 trụ cột OOP, phân biệt rạch ròi các mối quan hệ trong biểu đồ lớp UML (Association, Aggregation, Composition, Dependency), 5 nguyên lý SOLID và bảng nhận diện nhanh các mẫu thiết kế GoF thường gặp trong đề thi.",
    category: "Lập Trình",
    fileType: "PDF",
    size: "110 KB",
    version: "2.0",
    readTime: "7 phút đọc",
    author: "Nguyễn Mạnh Trường",
    tags: ["OOP", "SOLID", "Design Patterns", "UML", "Kiến trúc phần mềm"],
    fileUrl: "/docs/cam-nang-oop-solid-design-patterns.pdf",
    attachments: [
      {
        id: "att-oop-pdf",
        title: "Bản PDF Cẩm nang OOP, UML, SOLID & Bảng nhận diện 23 Design Patterns (A4)",
        fileUrl: "/docs/cam-nang-oop-solid-design-patterns.pdf",
        fileType: "PDF",
        size: "110 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1797930000000,
    content: `## 📌 Tổng quan tài liệu

Tài liệu tổng hợp toàn bộ kiến thức cốt lõi của môn **Thiết kế Phần mềm Hướng đối tượng (Object-Oriented Software Design)**, tập trung vào cách đọc biểu đồ lớp **UML**, nhận biết vi phạm **SOLID** trong mã nguồn và mẹo phân biệt nhanh **23 mẫu thiết kế kinh điển (Gang of Four - GoF)**.

---

## 🧩 1. Phân biệt 4 mối quan hệ dễ nhầm nhất trong UML Class Diagram

| Quan hệ | Ký hiệu UML | Bản chất vòng đời | Ví dụ minh họa chuẩn |
| :--- | :--- | :--- | :--- |
| **Dependency** | Mũi tên nét đứt \`- - >\` | Phụ thuộc tạm thời (thường truyền qua tham số phương thức). | \`OrderController\` gọi \`TaxCalculator\` trong một hàm xử lý. |
| **Association** | Mũi tên nét liền \`───>\` | Hai đối tượng có liên kết tham chiếu nhưng tồn tại độc lập. | \`GiangVien\` hướng dẫn nhiều \`SinhVien\`. |
| **Aggregation** | Hình thoi rỗng \`◇───\` | Quan hệ *Has-A* lỏng: đối tượng chứa bị hủy, thành phần con **vẫn tồn tại**. | \`PhongBan\` gồm các \`NhanVien\`. |
| **Composition** | Hình thoi đặc \`◆───\` | Quan hệ *Part-Of* chặt: đối tượng cha bị hủy, thành phần con **bị hủy theo**. | \`HoaDon\` chứa danh sách \`ChiTietHoaDon\`. |

---

## 🏛️ 2. Tóm tắt 5 nguyên lý thiết kế SOLID

- **S — Single Responsibility Principle (SRP):** Một lớp chỉ nên có duy nhất một lý do để thay đổi (tránh lớp "God Object" ôm cả xử lý nghiệp vụ, lưu DB lẫn xuất PDF).
- **O — Open/Closed Principle (OCP):** Mở cho việc mở rộng hành vi mới thông qua kế thừa/đa hình, nhưng đóng với việc sửa trực tiếp vào khối lệnh \`if/else\` hoặc \`switch\` cũ.
- **L — Liskov Substitution Principle (LSP):** Lớp con thay thế vào vị trí của lớp cha mà không ném ngoại lệ bất ngờ hay phá vỡ tiền/hậu điều kiện (ví dụ kinh điển: \`Square\` kế thừa \`Rectangle\` vi phạm LSP).
- **I — Interface Segregation Principle (ISP):** Tách Interface lớn thành các Interface nhỏ chuyên biệt để lớp thực thi không phải viết các phương thức rỗng không dùng tới.
- **D — Dependency Inversion Principle (DIP):** Module cấp cao và cấp thấp cùng phụ thuộc vào **Interface / Abstraction**, kết hợp **Dependency Injection (DI)**.

---

## 🎯 3. Dấu hiệu nhận biết nhanh các Design Patterns trọng tâm

- **Nhóm Khởi tạo (Creational):**
  - *Singleton:* Chỉ cho phép duy nhất 1 thực thể toàn cục (Logger, Config, Connection Pool).
  - *Factory Method vs Abstract Factory:* Factory Method tạo **1 sản phẩm** qua phương thức ghi đè ở lớp con; Abstract Factory tạo ** cả một họ sản phẩm đồng bộ** (ví dụ bộ nút + hộp thoại cho Dark Theme / Light Theme).
  - *Builder:* Khởi tạo đối tượng phức tạp có nhiều thuộc tính tùy chọn theo từng bước (\`.setHost().setPort().build()\`).
- **Nhóm Cấu trúc (Structural):**
  - *Adapter:* Chuyển đổi giao diện không tương thích của thư viện cũ/bên thứ ba cho khớp hệ thống mới.
  - *Decorator:* Bọc đối tượng để gắn thêm tính năng động lúc chạy mà không làm bùng nổ số lượng lớp con.
  - *Facade:* Cung cấp một mặt tiền hàm gọi đơn giản che đi sự phức tạp của nhiều hệ thống con phía sau.
- **Nhóm Hành vi (Behavioral):**
  - *Strategy:* Đóng gói từng thuật toán (tính phí vận chuyển, cổng thanh toán) để hoán đổi linh hoạt lúc runtime.
  - *Observer:* Thông báo tự động 1-nhiều khi trạng thái chủ thể thay đổi (Event Listener, Pub/Sub).

Tệp **PDF bản in A4 đầy đủ** đã được đính kèm ở phần **Tệp tài liệu mẫu** bên dưới.`,
  },
  {
    id: "doc-nextjs16-react19-security-guide",
    slug: "tai-lieu-nextjs-16-react-19-va-bao-mat-web",
    title: "Tài liệu Tổng hợp Next.js 16 App Router, React 19 & Bảo mật Web Hiện đại",
    description:
      "Tổng hợp kiến trúc React Server Components (RSC), quy ước thư mục App Router, Route Handlers, cấu hình CSP Nonce chống XSS qua proxy.js trên Next.js 16 cùng checklist tối ưu Core Web Vitals & HTTP Security Headers chuẩn A+.",
    category: "Lập Trình",
    fileType: "PDF",
    size: "111 KB",
    version: "1.6",
    readTime: "6 phút đọc",
    author: "Nguyễn Mạnh Trường",
    tags: ["Next.js 16", "React 19", "Web Security", "CSP Nonce", "Full-stack"],
    fileUrl: "/docs/tai-lieu-nextjs16-react19-fullstack.pdf",
    attachments: [
      {
        id: "att-nextjs-pdf",
        title: "Tài liệu mẫu PDF — Kiến trúc Next.js 16, React 19 & Checklist Bảo mật A+ (A4)",
        fileUrl: "/docs/tai-lieu-nextjs16-react19-fullstack.pdf",
        fileType: "PDF",
        size: "111 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1797843600000,
    content: `## 📌 Tổng quan tài liệu

Tài liệu đúc kết kiến trúc phát triển ứng dụng Web Full-stack hiện đại với **Next.js 16 (Turbopack)** và **React 19**, bao gồm cả những thay đổi quan trọng mới nhất (như quy ước \`proxy.js\` thay thế \`middleware.js\`, cơ chế **CSP Nonce** đạt chuẩn A+ trên MDN HTTP Observatory, và phân tách ranh giới Server/Client Components).

---

## ⚡ 1. Phân biệt Server Component và Client Component

| Tiêu chí | Server Component (Mặc định) | Client Component (\`"use client"\`) |
| :--- | :--- | :--- |
| **Môi trường chạy** | Chỉ thực thi trên Server, không phát sinh JS bundle cho component. | Render khung HTML ban đầu trên Server và Hydrate trên trình duyệt. |
| **Tác vụ phù hợp** | Đọc DB/REST nội bộ, giữ API Secret, xuất SEO \`metadata\`. | Quản lý \`useState\`, \`useEffect\`, sự kiện chuột/bàn phím, \`localStorage\`. |
| **Quy tắc tối ưu** | Giữ ở các tầng bố cục cha cao nhất có thể. | Đẩy xuống các thành phần tương tác nhỏ nhất (Leaf Components). |

---

## 🔐 2. Mẫu cấu hình CSP Nonce chuẩn trên Next.js 16 (\`proxy.js\`)

Trên Next.js 16, tệp \`proxy.js\` đặt ở thư mục gốc giúp tạo mã khóa \`nonce\` dùng một lần cho từng request, loại bỏ hoàn toàn từ khóa \`'unsafe-inline'\` trong \`script-src\`:

\`\`\`javascript
import { NextResponse } from "next/server";

export function proxy(request) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const nonce = btoa(String.fromCharCode(...bytes));

  const csp = [
    "default-src 'self'",
    \`script-src 'self' 'nonce-\${nonce}'\`,
    "style-src 'self' 'unsafe-inline'",
    "object-src 'none'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
\`\`\`

---

## ✅ 3. Checklist 5 bước kiểm tra trước khi Deploy Production

1. **Bảo vệ toàn bộ API Route (\`app/api/...\`):** Luôn xác minh ID Token / Session phía máy chủ, tuyệt đối không tin tưởng dữ liệu phân quyền gửi từ client.
2. **Kiểm tra HTTP Security Headers:** Đảm bảo có đủ \`Content-Security-Policy\`, \`Strict-Transport-Security\` (HSTS), \`X-Content-Type-Options: nosniff\`, \`X-Frame-Options\` và mã băm \`integrity\` (SRI) cho script CDN.
3. **Loại bỏ Waterfall khi tải dữ liệu:** Gom các truy vấn độc lập vào \`Promise.all()\`.
4. **Tối ưu phông chữ & hình ảnh:** Dùng \`next/font/google\` với \`subsets: ["latin", "vietnamese"]\` và cấu hình \`remotePatterns\` chặt chẽ cho \`next/image\`.
5. **Tách biệt tệp cấu hình nhạy cảm:** Kiểm tra \`.gitignore\` để không lộ \`.env.local\` hoặc khóa Service Role.`,
  },
  {
    id: "doc-android-kotlin-mvvm-handbook",
    slug: "so-tay-lap-trinh-android-kotlin-va-kien-truc-mvvm",
    title: "Sổ tay Lập trình Android Hiện đại: Kotlin, Activity Lifecycle & Kiến trúc MVVM",
    description:
      "Tóm tắt 4 thành phần cốt lõi (Activity, Service, Broadcast Receiver, Content Provider), sơ đồ vòng đời Activity, luồng dữ liệu một chiều với ViewModel + StateFlow, xử lý bất đồng bộ bằng Kotlin Coroutines và Room/Retrofit.",
    category: "Lập Trình",
    fileType: "PDF",
    size: "94 KB",
    version: "1.4",
    readTime: "5 phút đọc",
    author: "Nguyễn Mạnh Trường",
    tags: ["Android", "Kotlin", "MVVM", "Coroutines", "Jetpack"],
    fileUrl: "/docs/so-tay-lap-trinh-android-kotlin-mvvm.pdf",
    attachments: [
      {
        id: "att-android-pdf",
        title: "Sổ tay PDF A4 — Lập trình Android Kotlin, Vòng đời & MVVM (v1.4)",
        fileUrl: "/docs/so-tay-lap-trinh-android-kotlin-mvvm.pdf",
        fileType: "PDF",
        size: "94 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1797757200000,
    content: `## 📌 Tổng quan tài liệu

Tài liệu hệ thống hóa nhanh nền tảng phát triển ứng dụng **Android với ngôn ngữ Kotlin**, từ các câu hỏi lý thuyết căn bản về **4 App Components & Vòng đời Activity** đến mô hình kiến trúc chuẩn **MVVM (Model – View – ViewModel)** đang được Google khuyến nghị trong thực tế.

---

## 📱 1. Bốn thành phần nền tảng của ứng dụng Android

| Thành phần | Chức năng chính | Lưu ý hay hỏi trong bài thi |
| :--- | :--- | :--- |
| **Activity** | Điểm giao tiếp hiển thị màn hình giao diện người dùng. | Mặc định bị hủy và khởi tạo lại khi xoay màn hình (Configuration Change). |
| **Service** | Chạy tác vụ ngầm không có giao diện (nhạc, tải tệp). | Mặc định vẫn chạy trên **Main Thread** nên tác vụ nặng phải tách sang Coroutine/WorkManager. |
| **Broadcast Receiver** | Nhận thông điệp sự kiện từ hệ thống hoặc ứng dụng khác. | Hàm \`onReceive()\` không được xử lý quá 10 giây để tránh treo ứng dụng (ANR). |
| **Content Provider** | Quản lý & chia sẻ tập dữ liệu chuẩn hóa giữa nhiều ứng dụng. | Truy xuất qua \`ContentResolver\` cùng đường dẫn \`content://authority/path\`. |

---

## 🔄 2. Luồng trạng thái Vòng đời Activity & ViewModel

Chuỗi callback chuẩn khi mở và đóng một màn hình:
\`onCreate()\` → \`onStart()\` *(bắt đầu nhìn thấy)* → \`onResume()\` *(tương tác trực tiếp)* → \`onPause()\` *(mất tiêu điểm)* → \`onStop()\` *(bị che khuất hoàn toàn)* → \`onDestroy()\`.

\`\`\`kotlin
class ExamViewModel(private val repo: ExamRepository) : ViewModel() {
    private val _state = MutableStateFlow<ExamUiState>(ExamUiState.Loading)
    val state: StateFlow<ExamUiState> = _state.asStateFlow()

    fun loadQuestions(topicId: String) = viewModelScope.launch {
        runCatching { repo.getQuestions(topicId) }
            .onSuccess { _state.value = ExamUiState.Ready(it) }
            .onFailure { _state.value = ExamUiState.Error(it.localizedMessage ?: "Lỗi mạng") }
    }
}
\`\`\`

---

## ⚙️ 3. Ba bộ điều phối luồng (Kotlin Coroutines Dispatchers)

- **\`Dispatchers.Main\`:** Dành riêng cho thao tác cập nhật giao diện nhẹ nhàng (tuyệt đối không gọi mạng hay truy vấn SQLite gây lỗi ANR sau 5 giây).
- **\`Dispatchers.IO\`:** Tối ưu cho truy xuất cơ sở dữ liệu **Room**, đọc/ghi tệp và gọi REST API qua **Retrofit / OkHttp**.
- **\`Dispatchers.Default\`:** Dành cho các phép tính nặng trên CPU như phân tích chuỗi JSON lớn, lọc/sắp xếp danh sách dữ liệu lớn.`,
  },
  {
    id: "doc-git-github-conventional-commits",
    slug: "bang-tra-cuu-git-github-workflow-va-conventional-commits",
    title: "Bảng tra cứu nhanh Git, GitHub Workflow & Chuẩn Conventional Commits",
    description:
      "Cheat-sheet tổng hợp các câu lệnh Git thực chiến hằng ngày, quy trình phân nhánh & rebase sạch, chuẩn đặt tên Conventional Commits, thao tác cứu hộ an toàn (restore, revert, reflog) và nguyên tắc bảo mật kho mã nguồn.",
    category: "Hướng dẫn",
    fileType: "PDF",
    size: "136 KB",
    version: "1.2",
    readTime: "5 phút đọc",
    author: "Nguyễn Mạnh Trường",
    tags: ["Git", "GitHub", "DevOps", "Cheatsheet", "Conventional Commits"],
    fileUrl: "/docs/bang-tra-cuu-git-github-workflow.pdf",
    attachments: [
      {
        id: "att-git-pdf",
        title: "Cheat-sheet PDF A4 — Lệnh Git thực chiến & Conventional Commits (v1.2)",
        fileUrl: "/docs/bang-tra-cuu-git-github-workflow.pdf",
        fileType: "PDF",
        size: "136 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1797670800000,
    content: `## 📌 Tổng quan tài liệu

Bảng tra cứu nhanh (Cheat-sheet) tổng hợp các câu lệnh **Git & GitHub** thông dụng nhất khi làm đồ án môn học cũng như dự án phần mềm thực tế, giúp giữ lịch sử commit sạch sẽ, dễ đọc và xử lý an toàn khi lỡ thao tác nhầm.

---

## 💻 1. Nhóm câu lệnh làm việc hằng ngày

| Tác vụ | Câu lệnh khuyến nghị | Công dụng thực tế |
| :--- | :--- | :--- |
| Kiểm tra nhanh thay đổi | \`git status -s\` & \`git diff --staged\` | Soát kỹ từng dòng code đã đưa vào vùng Staging trước khi tạo commit. |
| Tạo và chuyển nhánh mới | \`git switch -c feat/ten-nhanh\` | Tách biệt rõ thao tác chuyển nhánh (\`switch\`) và khôi phục tệp (\`restore\`). |
| Đồng bộ lịch sử thẳng | \`git pull --rebase origin main\` | Đặt các commit cục bộ lên trên nhánh chính mới nhất, tránh tạo merge commit rác. |
| Cất tạm công việc dở dang | \`git stash push -m "ghi-chu"\` | Lưu tạm thay đổi để chuyển nhánh khẩn cấp rồi lấy lại bằng \`git stash pop\`. |

---

## 🏷️ 2. Quy ước đặt tên Commit (Conventional Commits)

Định dạng chuẩn: \`<tiền-tố>(<phạm-vi>): <mô tả ngắn gọn>\`

- **\`feat(quiz):\`** Bổ sung tính năng mới cho người dùng.
- **\`fix(auth):\`** Sửa lỗi logic hoặc giao diện trong ứng dụng.
- **\`sec(csp):\`** Cải thiện bảo mật, phân quyền hoặc vá lỗ hổng.
- **\`perf(cache):\`** Tối ưu tốc độ phản hồi và hiệu năng truy vấn.
- **\`docs\` / \`refactor\` / \`test\` / \`chore\`:** Cập nhật tài liệu, dọn dẹp cấu trúc mã, viết kiểm thử tự động hoặc nâng cấp công cụ build.

---

## 🛟 3. Bốn lệnh "cứu hộ" an toàn không làm mất code

\`\`\`bash
# Bỏ stage tệp vừa git add nhầm nhưng vẫn giữ nguyên toàn bộ code đã viết
git restore --staged duong-dan/tep.js

# Bổ sung tệp bị sót hoặc sửa lại tiêu đề của commit gần nhất (khi chưa push)
git commit --amend -m "feat(blog): hỗ trợ hiển thị bảng Markdown GFM"

# Hủy bỏ tác động của một commit đã push lên nhánh chung mà không viết lại lịch sử
git revert <ma-commit>

# Xem nhật ký mọi dịch chuyển của HEAD để khôi phục commit lỡ reset nhầm
git reflog
\`\`\``,
  },
  {
    id: "doc-owasp-mastg-security-repo",
    slug: "owasp-mastg-cam-nang-kiem-thu-bao-mat-ung-dung-di-dong",
    title: "OWASP MASTG — Cẩm nang Kiểm thử & Đánh giá Bảo mật Ứng dụng Di động",
    description:
      "Kho tài liệu chuẩn quốc tế chính thức từ OWASP (Mobile Application Security Testing Guide & MASVS) hướng dẫn chi tiết phương pháp phân tích tĩnh/động, kiểm thử mật mã, lưu trữ an toàn và bảo mật kết nối mạng trên Android & iOS.",
    category: "An toàn mạng không dây & di động",
    fileType: "GITHUB",
    size: "Open Source",
    version: "2.0",
    readTime: "5 phút đọc",
    author: "OWASP Foundation",
    tags: ["OWASP", "MASTG", "Mobile Security", "Android", "iOS"],
    fileUrl: "https://github.com/OWASP/owasp-mastg",
    attachments: [
      {
        id: "att-owasp-repo",
        title: "Kho mã nguồn & Tài liệu gốc OWASP MASTG trên GitHub",
        fileUrl: "https://github.com/OWASP/owasp-mastg",
        fileType: "GITHUB",
        size: "Open Source",
      },
      {
        id: "att-wireless-companion",
        title: "Sổ tay tóm tắt tiếng Việt — An toàn Mạng Không dây & OWASP Mobile (PDF)",
        fileUrl: "/docs/so-tay-an-toan-mang-khong-day-di-dong.pdf",
        fileType: "PDF",
        size: "126 KB",
      },
    ],
    published: true,
    membersOnly: false,
    createdAt: 1797584400000,
    content: `## 📌 Tổng quan tài liệu

**OWASP MASTG (Mobile Application Security Testing Guide)** — trước đây gọi là *MSTG* — là bộ tài liệu tham chiếu toàn diện nhất thế giới về kỹ thuật kiểm thử, dịch ngược và bảo vệ an toàn ứng dụng di động trên hai hệ điều hành **Android** và **iOS**, đi đôi với bộ tiêu chuẩn xác minh **OWASP MASVS**.

---

## 🧭 1. Các nhóm tiêu chuẩn kiểm thử cốt lõi trong MASVS / MASTG

| Nhóm kiểm soát | Mã MASVS | Trọng tâm đánh giá thực tế |
| :--- | :--- | :--- |
| **Lưu trữ dữ liệu** | \`MASVS-STORAGE\` | Bảo vệ dữ liệu nhạy cảm trong Keystore/Keychain, SQLite mã hóa, chống rò rỉ qua Logcat, Backup hay chụp màn hình nền. |
| **Mật mã học** | \`MASVS-CRYPTO\` | Sử dụng thuật toán chuẩn (AES-GCM, SHA-256+, RSA/ECDSA), sinh số ngẫu nhiên an toàn và không hardcode khóa bí mật. |
| **Xác thực & Phiên** | \`MASVS-AUTH\` | Quản lý Biometric Auth đúng chuẩn phần cứng (CryptoObject), bảo vệ vòng đời Access/Refresh Token ở phía Backend. |
| **Giao tiếp mạng** | \`MASVS-NETWORK\` | Ép buộc HTTPS/TLS 1.2+, cấu hình Network Security Config và triển khai **Certificate Pinning** đúng cách. |
| **Tương tác nền tảng** | \`MASVS-PLATFORM\` | Kiểm soát WebView (tắt JS bridge nguy hiểm), Deep Links / App Links và phân quyền Exported Activities/Receivers. |
| **Chống dịch ngược** | \`MASVS-RESILIENCE\` | Làm rối mã (R8/ProGuard), phát hiện môi trường Root/Jailbreak, Debugger và chống hook runtime (Frida). |

---

## 🛠️ 2. Gợi ý cách khai thác tài liệu hiệu quả cho học viên

1. **Đọc bản tóm tắt tiếng Việt trước:** Xem nhanh tệp PDF *Sổ tay An toàn Mạng Không dây & Di động* đính kèm bên dưới để nắm khung khái niệm cốt lõi phục vụ thi lý thuyết.
2. **Tra cứu tình huống thực hành (Test Cases):** Mở kho GitHub **OWASP MASTG** (hoặc bấm nút *Xem thử tệp* bên dưới để đọc trực tiếp README ngay trên trang) khi cần làm bài tập lớn về phân tích tĩnh APK bằng \`jadx\` hoặc phân tích động với \`ADB\` / \`OWASP ZAP\`.`,
  },
];


