import React from 'react';
import { Spotlight } from './Spotlight';

interface GlobalSpotlightModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSpotlightModal: React.FC<GlobalSpotlightModalProps> = ({ isOpen, onClose }) => {
  return <Spotlight mode="overlay" isOpen={isOpen} onClose={onClose} />;
};
