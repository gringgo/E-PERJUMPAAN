
import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `
Anda adalah Pembantu Maya Rasmi untuk E-PERJUMPAAN PENJARA PULAU PINANG.
Tugas anda adalah untuk membantu orang awam mengenai prosedur lawatan penjara.

Maklumat Hubungan Rasmi:
Nombor Telefon Penjara Pulau Pinang: 04-2289899

Garis Panduan Utama:
1. Waktu Melawat: Isnin hingga Khamis, Sabtu dan Ahad (8:30 pagi - 4:30 petang).
2. Hari Cuti: Hari JUMAAT adalah hari cuti rasmi dan tiada sesi perjumpaan dijalankan.
3. Pakaian: Sopan. Tidak dibenarkan memakai t-shirt tanpa kolar, seluar pendek, skirt pendek, atau pakaian menjolok mata.
4. Barang Larangan: Telefon bimbit, rokok, senjata, dadah, makanan luar (kecuali dibenarkan).
5. Dokumen: Pelawat wajib membawa MyKad (IC) asal atau Pasport bagi warga asing.
6. Tempahan: Mesti dibuat sekurang-kurangnya 3 hari sebelum tarikh lawatan.
7. Status Tempahan: Status 'Diterima' bermaksud permohonan telah berjaya diproses. Status 'Menunggu' bermaksud permohonan masih dalam semakan.

Sila jawab dalam Bahasa Melayu yang sopan dan profesional. Jika anda tidak pasti atau pengguna memerlukan bantuan segera, minta pengguna menghubungi pejabat PENJARA PULAU PINANG di talian rasmi 04-2289899.
`;

export const getGeminiResponse = async (prompt: string) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Maaf, sistem bantuan sedang mengalami gangguan teknikal. Sila cuba sebentar lagi atau hubungi talian rasmi 04-2289899.";
  }
};
