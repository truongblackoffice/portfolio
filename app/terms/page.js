import LegalDocument from "@/components/LegalDocument";

export const metadata = {
  title: "Điều khoản sử dụng",
  description:
    "Điều khoản sử dụng website manhtruong.io.vn — quy định về tài khoản, bản quyền bài viết, tài liệu học tập và hệ thống ôn thi trắc nghiệm trực tuyến.",
  alternates: {
    canonical: "https://manhtruong.io.vn/terms",
  },
  openGraph: {
    title: "Điều khoản sử dụng | Nguyễn Mạnh Trường",
    description:
      "Quy định và điều khoản sử dụng kho tài liệu, bài viết và phòng thi trắc nghiệm trên manhtruong.io.vn.",
    url: "https://manhtruong.io.vn/terms",
    type: "website",
  },
};

export default function TermsOfServicePage() {
  return <LegalDocument mode="terms" />;
}
