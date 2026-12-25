import styled from "styled-components";

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const Hint = styled.p`
  margin: 0;
  color: #666666;
  font-size: 14px;
`;

export const ErrorText = styled.p`
  margin: 0;
  color: #c53030;
  font-size: 14px;
`;

export const FileBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fafafa;

  a {
    color: #007bff;
    font-weight: 600;
    word-break: break-all;
  }

  small {
    display: block;
    color: #666666;
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const ActionButton = styled.button<{ $variant?: "danger" | "ghost" }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid
    ${({ $variant }) => ($variant === "danger" ? "#c53030" : "#007bff")};
  background: ${({ $variant }) =>
    $variant === "danger" || $variant === "ghost" ? "#ffffff" : "#007bff"};
  color: ${({ $variant }) =>
    $variant === "danger"
      ? "#c53030"
      : $variant === "ghost"
      ? "#007bff"
      : "#ffffff"};
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export const Summary = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: #333333;
  font-size: 14px;

  strong {
    display: block;
    font-size: 16px;
  }
`;

export const MapCanvas = styled.div`
  height: 260px;
  border-radius: 8px;
  overflow: hidden;
  isolation: isolate;

  .leaflet-container {
    z-index: 0;
    width: 100%;
    height: 100%;
  }
`;
