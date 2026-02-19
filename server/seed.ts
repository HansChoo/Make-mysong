import { db } from "./db";
import { songs } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existing = await db.select().from(songs).limit(1);
  if (existing.length > 0) return;

  console.log("Seeding database with sample songs...");

  await db.insert(songs).values([
    {
      title: "비 오는 날의 고백",
      artist: "김하은",
      genre: "팝 발라드",
      mood: "서정적인",
      bpm: 72,
      musicalKey: "C Major",
      lyrics: "[Verse 1]\n빗소리가 창문을 두드리면\n너의 목소리가 들려와\n우산 없이 걸었던 그 골목길\n아직도 기억나\n\n[Chorus]\n비 오는 날이면 생각나\n너와 나 둘만의 세계\n젖은 어깨 위로 내린 빗방울처럼\n내 마음도 젖어가",
      audioUrl: "",
      imageUrl: "",
      duration: "3:42",
      price: "협의",
      featured: true,
    },
    {
      title: "여름밤의 꿈",
      artist: "이준호",
      genre: "K-Pop",
      mood: "신나는",
      bpm: 128,
      musicalKey: "G Major",
      lyrics: "[Verse 1]\n뜨거운 태양 아래서\n시원한 바람이 불어와\n네 손을 잡고 달려가는\n이 순간이 영원하길\n\n[Chorus]\n여름밤의 꿈처럼\n우리 함께 춤을 춰\n별빛 아래 빛나는\n이 밤을 멈추지 마",
      audioUrl: "",
      imageUrl: "",
      duration: "3:15",
      price: "협의",
      featured: true,
    },
    {
      title: "커피 한 잔의 여유",
      artist: "박서연",
      genre: "어쿠스틱",
      mood: "따뜻한",
      bpm: 95,
      musicalKey: "D Major",
      lyrics: "[Verse 1]\n아침 햇살이 비추는 카페\n창가에 앉아 너를 떠올려\n달콤한 향기 속에 숨겨진\n우리의 작은 이야기\n\n[Chorus]\n커피 한 잔의 여유처럼\n천천히 너에게 다가가\n따뜻한 한마디면 충분해\n오늘도 좋은 하루가 될 거야",
      audioUrl: "",
      imageUrl: "",
      duration: "4:10",
      price: "협의",
      featured: false,
    },
    {
      title: "도시의 밤",
      artist: "최민석",
      genre: "R&B",
      mood: "몽환적인",
      bpm: 85,
      musicalKey: "A Minor",
      lyrics: "[Verse 1]\n네온 불빛이 번지는 밤\n거리 위에 흐르는 멜로디\n너의 눈동자 속에 비친\n이 도시의 모든 빛\n\n[Chorus]\n도시의 밤은 우리의 것\n끝없는 길을 함께 걸어\n별들이 잠든 이 시간에\n너만을 위한 노래를 해",
      audioUrl: "",
      imageUrl: "",
      duration: "3:55",
      price: "협의",
      featured: true,
    },
    {
      title: "그리움의 편지",
      artist: "정유진",
      genre: "팝 발라드",
      mood: "슬픈",
      bpm: 68,
      musicalKey: "E Minor",
      lyrics: "[Verse 1]\n오래된 사진 속 너의 미소\n바래진 글씨처럼 흐릿해져\n전하지 못한 마지막 인사\n바람에 실어 보내\n\n[Chorus]\n그리움이 편지가 되어\n너에게 닿길 바라며\n이 밤이 지나고 나면\n다시 만날 수 있을까",
      audioUrl: "",
      imageUrl: "",
      duration: "4:28",
      price: "협의",
      featured: false,
    },
    {
      title: "춤추는 불꽃",
      artist: "한승우",
      genre: "EDM",
      mood: "강렬한",
      bpm: 140,
      musicalKey: "F Minor",
      lyrics: "[Verse 1]\n어둠 속에서 타오르는\n우리의 열정을 느껴봐\n멈출 수 없는 이 리듬에\n모든 걸 맡겨봐\n\n[Chorus]\n춤추는 불꽃처럼\n우리 함께 타올라\n이 밤을 밝혀줄\n뜨거운 에너지",
      audioUrl: "",
      imageUrl: "",
      duration: "3:30",
      price: "협의",
      featured: false,
    },
  ]);

  console.log("Database seeded successfully!");
}
