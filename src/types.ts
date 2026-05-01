import { Timestamp } from 'firebase/firestore';

export type PostType = 'reel' | 'photo' | 'text';

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL?: string;
  bio?: string;
  followersCount: number;
  followingCount: number;
  createdAt: Timestamp;
}

export interface Post {
  id: string;
  authorId: string;
  authorName?: string;
  authorPhoto?: string;
  type: PostType;
  content: string;
  mediaUrl?: string;
  likesCount: number;
  commentsCount: number;
  createdAt: Timestamp;
}

export interface Chat {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  updatedAt: Timestamp;
  otherUser?: UserProfile;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  isAiResponse?: boolean;
  createdAt: Timestamp;
}

export interface Story {
  id: string;
  userId: string;
  userPhoto?: string;
  userName?: string;
  mediaUrl: string;
  createdAt: Timestamp;
}
