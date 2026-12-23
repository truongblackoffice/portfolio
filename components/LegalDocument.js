"use client";
import Link from "next/link";
import { useSite } from "@/lib/SiteContext";

const PRIVACY_SECTIONS = [
  { id: "overview", title: "1. Giới thiệu & Phạm vi áp dụng" },
  { id: "data-collected", title: "2. Dữ liệu chúng tôi thu thập" },
  { id: "purpose", title: "3. Mục đích sử dụng dữ liệu" },
  { id: "google-api", title: "4. Dịch vụ Google & Cam kết Limited Use" },
  { id: "storage-security", title: "5. Hạ tầng lưu trữ & Bảo mật kỹ thuật" },
  { id: "cookies", title: "6. Cookie & Bộ nhớ trình duyệt" },
  { id: "user-rights", title: "7. Quyền của người dùng & Xóa dữ liệu" },
  { id: "contact", title: "8. Thông tin liên hệ về quyền riêng tư" },
];

const TERMS_SECTIONS = [
  { id: "acceptance", title: "1. Chấp nhận điều khoản" },
  { id: "service-scope", title: "2. Mục đích & Phạm vi nền tảng" },
  { id: "accounts", title: "3. Tài khoản người dùng & Bảo mật" },
  { id: "acceptable-use", title: "4. Quy tắc ứng xử & Hành vi bị cấm" },
  { id: "intellectual-property", title: "5. Sở hữu trí tuệ & Tài liệu chia sẻ" },
  { id: "disclaimer", title: "6. Miễn trừ & Giới hạn trách nhiệm" },
  { id: "changes", title: "7. Cập nhật điều khoản & Luật áp dụng" },
  { id: "contact", title: "8. Liên hệ hỗ trợ" },
];

export default function LegalDocument({ mode = "privacy" }) {
  const { site } = useSite();
  const isPrivacy = mode === "privacy";
  const legal = site?.legalConfig || {};

  const ownerName = legal.ownerName || site?.siteName || "Nguyễn Mạnh Trường";
  const contactEmail = legal.contactEmail || site?.floatingContact?.email || "pcrongvang@gmail.com";
  const domain = legal.domain || "manhtruong.io.vn";
  const updatedAt = legal.updatedAt || "23/12/2026";
  const extraNote = isPrivacy ? legal.privacyExtraNote : legal.termsExtraNote;
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <div className="container section">
      <div className="legal-hero glass reveal">
        <div className="legal-top-bar">
          <span className="eyebrow">
            {isPrivacy ? "🛡️ Quyền riêng tư & Bảo vệ dữ liệu" : "📜 Quy định & Điều khoản"}
          </span>
          <div className="legal-switch" role="navigation" aria-label="Chuyển trang pháp lý">
            <Link
              href="/privacy"
              className={`legal-switch-btn ${isPrivacy ? "active" : ""}`}
            >
              🛡️ Chính sách bảo mật
            </Link>
            <Link
              href="/terms"
              className={`legal-switch-btn ${!isPrivacy ? "active" : ""}`}
            >
              📜 Điều khoản sử dụng
            </Link>
          </div>
        </div>

        <h1 className="gradient-text legal-title">
          {isPrivacy ? "Chính sách bảo mật" : "Điều khoản sử dụng"}
        </h1>
        <p className="muted legal-lead">
          {isPrivacy
            ? `Chính sách này giải thích minh bạch cách ${domain} thu thập, sử dụng, lưu trữ và bảo vệ thông tin của bạn khi truy cập bài viết, tải tài liệu và sử dụng nền tảng ôn tập trắc nghiệm.`
            : `Vui lòng đọc kỹ các điều khoản dưới đây trước khi sử dụng bài viết, kho tài liệu, phòng thi trắc nghiệm và các tiện ích trực tuyến trên ${domain}.`}
        </p>

        <div className="legal-meta-grid">
          <div className="legal-meta-item">
            <span className="muted">Đơn vị vận hành</span>
            <strong>{ownerName}</strong>
          </div>
          <div className="legal-meta-item">
            <span className="muted">Tên miền áp dụng</span>
            <strong>{domain}</strong>
          </div>
          <div className="legal-meta-item">
            <span className="muted">Cập nhật lần cuối</span>
            <strong>{updatedAt}</strong>
          </div>
          <div className="legal-meta-item">
            <span className="muted">Email liên hệ</span>
            <a href={`mailto:${contactEmail}`} className="gradient-text" style={{ fontWeight: 700 }}>
              {contactEmail}
            </a>
          </div>
        </div>
      </div>

      <div className="legal-layout">
        <aside className="legal-toc glass" aria-label="Mục lục">
          <div className="legal-toc-title">📑 Mục lục nhanh</div>
          <nav className="legal-toc-list">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.title}
              </a>
            ))}
          </nav>
        </aside>

        <div className="legal-body">
          {isPrivacy ? (
            <>
              <section id="overview" className="legal-card glass">
                <h2>1. Giới thiệu &amp; Phạm vi áp dụng</h2>
                <p>
                  Chào mừng bạn đến với <strong>{domain}</strong> — website cá nhân, blog chia sẻ kiến thức công nghệ, thư viện tài liệu học tập và nền tảng ôn luyện trắc nghiệm trực tuyến do <strong>{ownerName}</strong> quản lý và vận hành.
                </p>
                <p>
                  Chúng tôi coi trọng quyền riêng tư của mọi độc giả và học viên. Chính sách bảo mật này được xây dựng phù hợp với các nguyên tắc bảo vệ dữ liệu cá nhân hiện hành tại Việt Nam (bao gồm Nghị định 13/2023/NĐ-CP) cũng như các tiêu chuẩn bảo mật ứng dụng web quốc tế.
                </p>
              </section>

              <section id="data-collected" className="legal-card glass">
                <h2>2. Dữ liệu chúng tôi thu thập</h2>
                <p>Bạn có thể đọc bài viết và xem các nội dung công khai mà không cần đăng ký tài khoản. Chúng tôi chỉ thu thập dữ liệu tối thiểu cần thiết trong các trường hợp sau:</p>
                <ul>
                  <li>
                    <strong>Thông tin tài khoản (khi bạn chủ động đăng ký hoặc đăng nhập):</strong> Họ tên hiển thị, địa chỉ email, ảnh đại diện công khai (khi đăng nhập qua Google) và mã định danh người dùng (UID) trên hệ thống Google Firebase Authentication. Mật khẩu đăng nhập bằng email được băm mã hóa trực tiếp bởi Google Firebase; quản trị viên tuyệt đối không thể xem mật khẩu gốc của bạn.
                  </li>
                  <li>
                    <strong>Dữ liệu học tập &amp; tương tác:</strong> Lịch sử làm bài thi thử trắc nghiệm, điểm số, thời gian hoàn thành trên bảng xếp hạng và nội dung tin nhắn bạn chủ động gửi qua biểu mẫu Liên hệ (<code>/contact</code>).
                  </li>
                  <li>
                    <strong>Nhật ký kỹ thuật &amp; an toàn hệ thống:</strong> Địa chỉ IP, thông tin loại trình duyệt/hệ điều hành (User-Agent), thời điểm truy cập và thao tác cơ bản trên trang nhằm mục đích chống spam, giới hạn tần suất yêu cầu (rate-limiting), phát hiện lỗi kỹ thuật và bảo vệ hệ thống trước các hành vi truy cập trái phép.
                  </li>
                </ul>
              </section>

              <section id="purpose" className="legal-card glass">
                <h2>3. Mục đích sử dụng dữ liệu</h2>
                <p>Thông tin thu thập được chỉ phục vụ cho các mục đích chính đáng sau:</p>
                <ul>
                  <li>Xác thực danh tính người dùng, duy trì phiên đăng nhập và phân quyền truy cập các tài liệu hoặc bộ đề dành cho thành viên.</li>
                  <li>Lưu trữ tiến độ ôn tập, thống kê kết quả thi thử và hiển thị bảng xếp hạng học tập.</li>
                  <li>Tiếp nhận, hỗ trợ và phản hồi các câu hỏi, góp ý hoặc đóng góp tài liệu từ bạn.</li>
                  <li>Giám sát hiệu năng, khắc phục sự cố kỹ thuật và ngăn chặn tấn công mạng.</li>
                </ul>
                <div className="legal-highlight">
                  🔒 <strong>Cam kết không thương mại hóa dữ liệu:</strong> Chúng tôi <strong>không bao giờ</strong> bán, cho thuê, trao đổi hoặc chia sẻ dữ liệu cá nhân của bạn cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hay tiếp thị thương mại.
                </div>
              </section>

              <section id="google-api" className="legal-card glass">
                <h2>4. Dịch vụ Google &amp; Cam kết Sử dụng Giới hạn (Limited Use)</h2>
                <p>Website tích hợp dịch vụ xác thực và API chính thức của Google với phạm vi quyền tối thiểu:</p>
                <ul>
                  <li>
                    <strong>Đăng nhập bằng Google (Google Sign-In / Firebase Auth):</strong> Chỉ sử dụng các quyền cơ bản (<code>openid</code>, <code>email</code>, <code>profile</code>) để tạo và đăng nhập tài khoản của bạn trên <strong>{domain}</strong>.
                  </li>
                  <li>
                    <strong>Sao lưu Google Drive dành riêng cho Quản trị viên:</strong> Chức năng sao lưu hệ thống trong trang Quản trị chỉ áp dụng cho Quản trị viên với phạm vi quyền giới hạn <code>https://www.googleapis.com/auth/drive.file</code>. Ứng dụng chỉ tạo, liệt kê hoặc khôi phục đúng các tệp sao lưu do chính website này tạo ra và <strong>không có quyền truy cập</strong> bất kỳ tệp tin hay thư mục cá nhân nào khác trên Google Drive.
                  </li>
                </ul>
                <p>
                  Việc sử dụng và truyền tải thông tin nhận được từ các API của Google sang bất kỳ ứng dụng nào khác trên <strong>{domain}</strong> tuân thủ nghiêm ngặt{" "}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noreferrer"
                    className="gradient-text"
                    style={{ fontWeight: 600 }}
                  >
                    Chính sách dữ liệu người dùng của Dịch vụ API Google (Google API Services User Data Policy) ↗
                  </a>
                  , bao gồm đầy đủ các yêu cầu về Sử dụng giới hạn (<em>Limited Use requirements</em>).
                </p>
              </section>

              <section id="storage-security" className="legal-card glass">
                <h2>5. Hạ tầng lưu trữ &amp; Bảo mật kỹ thuật</h2>
                <p>Dữ liệu của nền tảng được vận hành trên các nhà cung cấp hạ tầng đám mây đạt chuẩn bảo mật quốc tế:</p>
                <ul>
                  <li><strong>Cloudflare &amp; Vercel:</strong> Mạng phân phối nội dung (CDN), chứng chỉ mã hóa HTTPS/TLS 1.3, HSTS, chính sách bảo mật nội dung (CSP) và tường lửa bảo vệ DDoS.</li>
                  <li><strong>Google Firebase (Authentication &amp; Cloud Firestore):</strong> Quản lý xác thực tài khoản và cơ sở dữ liệu nội dung với quy tắc phân quyền (Security Rules) chặt chẽ.</li>
                  <li><strong>Supabase (Storage &amp; System Logs):</strong> Lưu trữ tệp tài liệu tải lên và nhật ký vận hành với cơ chế bảo mật cấp dòng (Row Level Security - RLS) chỉ cho phép máy chủ quản trị truy xuất.</li>
                  <li><strong>Google Gemini AI (khi Quản trị viên tạo đề):</strong> Chỉ xử lý nội dung văn bản học thuật được yêu cầu để trích xuất câu hỏi trắc nghiệm, không gửi dữ liệu định danh cá nhân của người học.</li>
                </ul>
              </section>

              <section id="cookies" className="legal-card glass">
                <h2>6. Cookie &amp; Bộ nhớ trình duyệt</h2>
                <p>
                  Website sử dụng <code>localStorage</code>, <code>sessionStorage</code> và cookie kỹ thuật thiết yếu để:
                </p>
                <ul>
                  <li>Ghi nhớ chế độ hiển thị Sáng / Tối (Light / Dark Mode) bạn đã chọn.</li>
                  <li>Lưu tạm các câu trả lời trắc nghiệm đang làm dở để tránh mất bài khi tải lại trang.</li>
                  <li>Duy trì trạng thái đăng nhập an toàn của Firebase Authentication.</li>
                  <li>Thống kê lưu lượng truy cập ẩn danh qua Google Analytics 4 (nếu được kích hoạt) nhằm tối ưu tốc độ và nội dung bài viết.</li>
                </ul>
                <p>Bạn có thể xóa dữ liệu bộ nhớ cục bộ hoặc tắt cookie bất kỳ lúc nào trong phần cài đặt trình duyệt.</p>
              </section>

              <section id="user-rights" className="legal-card glass">
                <h2>7. Quyền của người dùng &amp; Yêu cầu xóa dữ liệu</h2>
                <p>Bạn luôn có toàn quyền kiểm soát đối với thông tin cá nhân của mình:</p>
                <ul>
                  <li><strong>Xem &amp; Cập nhật:</strong> Đăng nhập và chỉnh sửa tên hiển thị, ảnh đại diện hoặc mật khẩu trực tiếp tại trang <Link href="/profile" className="gradient-text">Hồ sơ cá nhân (/profile)</Link>.</li>
                  <li><strong>Xuất hoặc Xóa tài khoản:</strong> Bạn có thể gửi yêu cầu xóa vĩnh viễn tài khoản cùng toàn bộ lịch sử làm bài và dữ liệu liên quan bằng cách nhắn qua <Link href="/contact" className="gradient-text">Trang Liên hệ (/contact)</Link> hoặc gửi email tới <a href={`mailto:${contactEmail}`} className="gradient-text">{contactEmail}</a>. Yêu cầu sẽ được xác nhận và xử lý hoàn tất trong vòng tối đa 72 giờ làm việc.</li>
                  <li><strong>Tự động dọn dẹp nhật ký:</strong> Các bản ghi nhật ký kỹ thuật được hệ thống tự động xoay vòng và xóa định kỳ theo chu kỳ lưu giữ an toàn.</li>
                </ul>
              </section>
            </>
          ) : (
            <>
              <section id="acceptance" className="legal-card glass">
                <h2>1. Chấp nhận điều khoản</h2>
                <p>
                  Khi truy cập, tra cứu tài liệu, đọc bài viết hoặc đăng ký tài khoản trên <strong>{domain}</strong>, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ các Điều khoản sử dụng này cùng với <Link href="/privacy" className="gradient-text">Chính sách bảo mật</Link> của chúng tôi. Nếu không đồng ý với bất kỳ điều khoản nào, bạn vui lòng ngừng sử dụng dịch vụ.
                </p>
              </section>

              <section id="service-scope" className="legal-card glass">
                <h2>2. Mục đích &amp; Phạm vi nền tảng</h2>
                <p>
                  <strong>{domain}</strong> là không gian chia sẻ kiến thức lập trình, công nghệ, tài liệu tham khảo và hệ thống phòng thi trắc nghiệm trực tuyến miễn phí phục vụ mục đích học tập, tự ôn luyện và nghiên cứu phi thương mại.
                </p>
                <p>
                  Chúng tôi có quyền nâng cấp, điều chỉnh giao diện, bổ sung hoặc tạm ngưng một số tính năng để bảo trì hệ thống mà không bắt buộc phải thông báo trước cho từng cá nhân.
                </p>
              </section>

              <section id="accounts" className="legal-card glass">
                <h2>3. Tài khoản người dùng &amp; Bảo mật</h2>
                <ul>
                  <li>Bạn chịu trách nhiệm cung cấp thông tin chính xác khi đăng ký và tự bảo mật mật khẩu hoặc tài khoản Google liên kết của mình.</li>
                  <li>Không được mạo danh tổ chức, cá nhân khác hoặc chia sẻ tài khoản cho các công cụ tự động (bot/crawler) truy cập trái phép.</li>
                  <li>Quản trị viên có quyền tạm khóa hoặc thu hồi quyền truy cập của tài khoản nếu phát hiện hành vi vi phạm điều khoản hoặc gây mất an toàn cho hệ thống.</li>
                </ul>
              </section>

              <section id="acceptable-use" className="legal-card glass">
                <h2>4. Quy tắc ứng xử &amp; Hành vi bị nghiêm cấm</h2>
                <p>Khi sử dụng nền tảng, bạn cam kết <strong>không</strong> thực hiện các hành vi sau:</p>
                <ul>
                  <li>Tấn công từ chối dịch vụ (DoS/DDoS), dò quét lỗ hổng, vượt rào phân quyền hoặc can thiệp trái phép vào API, máy chủ và cơ sở dữ liệu.</li>
                  <li>Sử dụng script tự động gửi hàng loạt yêu cầu làm quá tải phòng thi thử hoặc spam biểu mẫu liên hệ.</li>
                  <li>Đăng tải, phát tán mã độc, liên kết lừa đảo (phishing) hoặc nội dung vi phạm pháp luật Việt Nam.</li>
                  <li>Sao chép hàng loạt toàn bộ cơ sở dữ liệu câu hỏi và bài viết để kinh doanh thương mại trái phép.</li>
                </ul>
              </section>

              <section id="intellectual-property" className="legal-card glass">
                <h2>5. Sở hữu trí tuệ &amp; Tài liệu chia sẻ</h2>
                <ul>
                  <li>Các bài viết chuyên môn, thiết kế giao diện và mã nguồn phát triển riêng trên <strong>{domain}</strong> thuộc bản quyền của <strong>{ownerName}</strong> (trừ các thư viện mã nguồn mở và tài liệu có ghi chú nguồn tác giả tương ứng).</li>
                  <li>Bạn được phép in đề trắc nghiệm (qua tính năng <em>In đề A4 / Xuất PDF</em>) và chia sẻ liên kết bài viết cho mục đích học tập cá nhân, ôn thi phi lợi nhuận với điều kiện giữ nguyên ghi chú nguồn <strong>{domain}</strong>.</li>
                  <li><strong>Phản hồi bản quyền (DMCA / Takedown):</strong> Chúng tôi luôn tôn trọng quyền tác giả. Nếu bạn là chủ sở hữu bản quyền của bất kỳ tài liệu nào xuất hiện trên kho tài liệu và muốn bổ sung ghi công hoặc yêu cầu gỡ bỏ, vui lòng liên hệ qua email <a href={`mailto:${contactEmail}`} className="gradient-text">{contactEmail}</a>; chúng tôi sẽ kiểm tra và xử lý trong vòng 24–48 giờ.</li>
                </ul>
              </section>

              <section id="disclaimer" className="legal-card glass">
                <h2>6. Miễn trừ &amp; Giới hạn trách nhiệm</h2>
                <p>
                  Toàn bộ bài viết, tài liệu tổng hợp, bộ câu hỏi trắc nghiệm và phần giải thích đáp án (bao gồm nội dung có sự hỗ trợ biên soạn từ AI) được cung cấp trên tinh thần chia sẻ kiến thức và <strong>tham khảo học tập</strong>.
                </p>
                <p>
                  Mặc dù luôn nỗ lực kiểm duyệt kỹ lưỡng, chúng tôi không cam kết nội dung hoàn toàn không có sai sót đánh máy hoặc thay đổi theo chương trình mới. Học viên và độc giả cần đối chiếu thêm với giáo trình, văn bản và tài liệu chính thức của trường hoặc cơ quan đào tạo.
                </p>
              </section>

              <section id="changes" className="legal-card glass">
                <h2>7. Cập nhật điều khoản &amp; Luật áp dụng</h2>
                <p>
                  Điều khoản sử dụng này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam. Mọi bản cập nhật mới sẽ được công bố công khai tại trang này kèm theo ngày hiệu lực ở đầu trang.
                </p>
              </section>
            </>
          )}

          {extraNote && extraNote.trim() && (
            <section className="legal-card glass">
              <h2>📌 Ghi chú bổ sung từ Quản trị viên</h2>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75 }}>{extraNote}</div>
            </section>
          )}

          <section id="contact" className="legal-card glass">
            <h2>8. {isPrivacy ? "Thông tin liên hệ về quyền riêng tư" : "Liên hệ hỗ trợ"}</h2>
            <p>
              Nếu bạn có bất kỳ câu hỏi, góp ý hoặc yêu cầu nào liên quan đến{" "}
              {isPrivacy ? "Chính sách bảo mật và dữ liệu cá nhân" : "Điều khoản sử dụng"}, vui lòng liên hệ trực tiếp:
            </p>
            <ul>
              <li><strong>Quản trị viên:</strong> {ownerName}</li>
              <li>
                <strong>Email:</strong>{" "}
                <a href={`mailto:${contactEmail}`} className="gradient-text" style={{ fontWeight: 600 }}>
                  {contactEmail}
                </a>
              </li>
              <li>
                <strong>Biểu mẫu trực tuyến:</strong>{" "}
                <Link href="/contact" className="gradient-text" style={{ fontWeight: 600 }}>
                  https://{domain}/contact
                </Link>
              </li>
            </ul>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
              <Link href="/contact" className="btn btn-primary btn-sm">
                ✉️ Gửi yêu cầu liên hệ
              </Link>
              <Link href={isPrivacy ? "/terms" : "/privacy"} className="btn btn-ghost btn-sm">
                {isPrivacy ? "📜 Xem Điều khoản sử dụng →" : "🛡️ Xem Chính sách bảo mật →"}
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
