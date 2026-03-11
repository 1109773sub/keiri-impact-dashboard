import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import "./globals.css";
import ConfigureAmplify from "@/components/ConfigureAmplify";
import AwsAuthenticator from "@/components/AwsAuthenticator";
import GroupGate from "@/components/GroupGate";

const ALLOWED_GROUPS = ["ADMIN", "MEMBER_ACCOUNTING", "EDITOR_ACCOUNTING"];

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

const notoSerifJp = Noto_Serif_JP({
  variable: "--font-noto-serif-jp",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Keiri Impact Dashboard",
  description: "経理業務効率化の依頼・進捗・時間削減を可視化するダッシュボード",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={`${notoSansJp.variable} ${notoSerifJp.variable} antialiased`}>
          <ConfigureAmplify />
          <AwsAuthenticator>
            <GroupGate requiredGroups={ALLOWED_GROUPS}>
              {children}
            </GroupGate>
          </AwsAuthenticator>
        </body>
    </html>
  );
}
