import LegalDocument from "@/components/LegalDocument";

export const metadata = {
  title: "Chính sách bảo mật",
  description:
    "Chính sách bảo mật và quyền riêng tư của manhtruong.io.vn — minh bạch về dữ liệu tài khoản, lịch sử ôn tập trắc nghiệm, dịch vụ Google API và quyền của người dùng.",
  alternates: {
    canonical: "https://manhtruong.io.vn/privacy",
  },
  openGraph: {
    title: "Chính sách bảo mật | Nguyễn Mạnh Trường",
    description:
      "Chính sách bảo mật và bảo vệ dữ liệu cá nhân cho độc giả và học viên trên manhtruong.io.vn.",
    url: "https://manhtruong.io.vn/privacy",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  return <LegalDocument mode="privacy" />;
}
