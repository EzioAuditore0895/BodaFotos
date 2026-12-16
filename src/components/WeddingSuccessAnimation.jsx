import { LottieLight } from 'lottie-react';
import weddingSuccessAnimation from '../assets/wedding-success.json';

export default function WeddingSuccessAnimation() {
  return (
    <LottieLight
      aria-hidden="true"
      autoplay
      className="upload-success-animation"
      loop={false}
      src={weddingSuccessAnimation}
    />
  );
}
