import React, { useState, useEffect, useRef } from "react";
import { useField } from "@unform/core";
import { FiChevronDown, FiX } from "react-icons/fi";
import api from "../../services/api";
import { useToast } from "../../hooks/toast";
import {
  Container,
  SelectButton,
  SelectedItems,
  SelectedItem,
  Dropdown,
  SearchInput,
  DropdownItem,
  LoadingMessage,
  ErrorMessage,
} from "./styles";

interface SearchableItem {
  id: string;
  name: string;
}

interface MultiSelectSearchProps {
  name: string;
  endpoint: string;
  placeholder?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  errorDescription?: string;
  selectedLabel?: (count: number) => string;
}

function extractList(payload: unknown): SearchableItem[] {
  if (Array.isArray(payload)) {
    return payload as SearchableItem[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as { data?: unknown }).data)
  ) {
    return (payload as { data: SearchableItem[] }).data;
  }

  return [];
}

const MultiSelectSearch: React.FC<MultiSelectSearchProps> = ({
  name,
  endpoint,
  placeholder = "Selecione",
  emptyMessage = "Nenhum item disponível",
  loadingMessage = "Carregando...",
  errorDescription = "Erro ao carregar itens",
  selectedLabel = (count) =>
    `${count} ${count === 1 ? "item selecionado" : "itens selecionados"}`,
}) => {
  const { fieldName, defaultValue = [], error, registerField } = useField(name);
  const { addToast } = useToast();

  const [items, setItems] = useState<SearchableItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerField({
      name: fieldName,
      ref: containerRef.current,
      getValue: () => selectedIds,
      setValue: (_, value) => {
        setSelectedIds(Array.isArray(value) ? value : []);
      },
      clearValue: () => {
        setSelectedIds([]);
      },
    });
  }, [fieldName, registerField, selectedIds]);

  useEffect(() => {
    const loadItems = async () => {
      try {
        setLoading(true);
        const response = await api.get(endpoint);
        setItems(extractList(response.data));
      } catch {
        addToast({
          type: "error",
          title: "Erro ao carregar",
          description: errorDescription,
        });
      } finally {
        setLoading(false);
      }
    };

    loadItems();
  }, [addToast, endpoint, errorDescription]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    );
  };

  const handleRemove = (id: string) => {
    setSelectedIds((current) =>
      current.filter((selectedId) => selectedId !== id)
    );
  };

  const selectedItems = selectedIds.map((id) => {
    const item = items.find((candidate) => candidate.id === id);
    return { id, name: item?.name || "Carregando..." };
  });

  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
  const availableItems = items.filter((item) => {
    if (selectedIds.includes(item.id)) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    return item.name.toLocaleLowerCase("pt-BR").includes(normalizedSearch);
  });

  return (
    <Container ref={containerRef} isErrored={!!error}>
      <SelectButton
        className="select-button"
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        disabled={loading}
      >
        <span>
          {selectedIds.length > 0 ? selectedLabel(selectedIds.length) : placeholder}
        </span>
        <FiChevronDown className={isOpen ? "open" : ""} />
      </SelectButton>

      {selectedItems.length > 0 && (
        <SelectedItems>
          {selectedItems.map((item) => (
            <SelectedItem key={item.id}>
              <span>{item.name}</span>
              <button type="button" onClick={() => handleRemove(item.id)}>
                <FiX size={14} />
              </button>
            </SelectedItem>
          ))}
        </SelectedItems>
      )}

      {isOpen && (
        <Dropdown>
          <SearchInput
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar pelo nome"
            autoFocus
          />
          {loading ? (
            <LoadingMessage>{loadingMessage}</LoadingMessage>
          ) : availableItems.length === 0 ? (
            <LoadingMessage>
              {items.length === 0
                ? emptyMessage
                : normalizedSearch
                ? "Nenhum resultado para a busca"
                : "Todos os itens foram selecionados"}
            </LoadingMessage>
          ) : (
            availableItems.map((item) => (
              <DropdownItem key={item.id} onClick={() => handleToggle(item.id)}>
                {item.name}
              </DropdownItem>
            ))
          )}
        </Dropdown>
      )}

      {error && <ErrorMessage>{error}</ErrorMessage>}
    </Container>
  );
};

export default MultiSelectSearch;
