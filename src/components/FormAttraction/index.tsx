import React, { useCallback, useRef, useState, useEffect } from "react";
import {
  FiMapPin,
  FiClock,
  FiTrendingUp,
  FiArrowLeft,
  FiSave,
} from "react-icons/fi";
import { FormHandles } from "@unform/core";
import { Form } from "@unform/web";
import * as Yup from "yup";
import { useNavigate } from "react-router";

import api from "../../services/api";
import { useToast } from "../../hooks/toast";
import getValidationErrors from "../../utils/getValidationErrors";

import Input from "../Input";
import Textarea from "../Textarea";
import Select from "../Select";
import FileUpload from "../FileUpload";
import FileUploadMultiple from "../FileUploadMultiple";
import ScheduleForm, { ScheduleData } from "../ScheduleForm";
import MultiSelectCategories from "../MultiSelectCategories";
import MultiSelectTags from "../MultiSelectTags";
import MultiSelectSearch from "../MultiSelectSearch";
import AttractionTrailFile from "../AttractionTrailFile";
import { CategoryType } from "../../enums/CategoryType";
import { TagType } from "../../enums/TagType";

import {
  Container,
  FormStep,
  StepNumber,
  StepTitle,
  StepContent,
  FormActions,
  BackButton,
  SaveButton,
  FieldLabel,
  StepHint,
} from "./styles";
import { AttractionFormData, TrailSummary } from "../../types/Attraction";
import { DIFICULTY_OPTIONS } from "../../enums/Dificulty";

interface FormAttractionData {
  name: string;
  description: string;
  difficulty?: "easy" | "medium" | "hard" | "";
  estimatedTime?: number | "";
  distance?: number | "";
  latitude?: string;
  longitude?: string;
  howToArrive: string;
  elevationGain?: number | "";
  tags?: string[];
  categories?: string[];
  photo?: string;
  stampImage?: string | null;
  images: string[];
  schedules: ScheduleData[];
  placeToEatIds?: string[];
  placeToSleepIds?: string[];
  guideIds?: string[];
  producerIds?: string[];
  artisanIds?: string[];
}

interface FormAttractionProps {
  initialData?: AttractionFormData;
  method: "edit" | "add";
  url: string;
  /** Id da atração na edição; habilita o envio do arquivo da trilha. */
  attractionId?: string;
}

const FormAttraction: React.FC<FormAttractionProps> = ({
  initialData,
  method,
  url,
  attractionId,
}) => {
  const { addToast } = useToast();
  const formRef = useRef<FormHandles>(null);
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<ScheduleData[]>([]);

  useEffect(() => {
    if (initialData?.schedules) {
      const mappedSchedules = initialData.schedules.map((schedule: any) => ({
        dayOfWeek: schedule.dayOfWeek,
        openingTime: schedule.openingTime || "08:00",
        closingTime: schedule.closingTime || "18:00",
        isClosed: schedule.isClosed || false,
      }));
      setSchedules(mappedSchedules);
    }
  }, [initialData]);

  // A API só manda os campos trail* depois do PR de KMZ; sem eles a etapa
  // fica escondida.
  const supportsTrailFile =
    method === "edit" &&
    Boolean(attractionId) &&
    !!initialData &&
    Object.prototype.hasOwnProperty.call(initialData, "trailFile");

  const applyTrailSummary = useCallback(
    (summary: TrailSummary) => {
      if (summary.distanceMeters > 0) {
        formRef.current?.setFieldValue(
          "distance",
          Math.round(summary.distanceMeters)
        );
      }
      if (summary.elevationGainMeters && summary.elevationGainMeters > 0) {
        formRef.current?.setFieldValue(
          "elevationGain",
          Math.round(summary.elevationGainMeters)
        );
      }
      addToast({
        type: "info",
        title: "Campos preenchidos",
        description:
          'Distância e elevação vieram da trilha. Clique em "Atualizar Atração" para salvar.',
      });
    },
    [addToast]
  );

  const handleSubmit = useCallback(
    async (data: FormAttractionData) => {
      formRef.current?.setErrors({});
      try {
        const formDataWithSchedules = {
          ...data,
          schedules: schedules,
          images: data.images || [],
        };

        const emptyToNull = (value: unknown) => {
          if (value === "" || value === undefined || value === null) {
            return null;
          }

          const numericValue = Number(value);
          return Number.isNaN(numericValue) ? null : numericValue;
        };

        const schema = Yup.object().shape({
          name: Yup.string().required("Nome obrigatório"),
          description: Yup.string().required("Descrição obrigatória"),
          difficulty: Yup.string()
            .transform((value) => (value === "" ? null : value))
            .nullable()
            .oneOf(["easy", "medium", "hard", null], "Dificuldade inválida"),
          estimatedTime: Yup.number()
            .transform((value, originalValue) =>
              originalValue === "" || originalValue == null ? null : value
            )
            .nullable()
            .positive("Tempo estimado deve ser positivo"),
          distance: Yup.number()
            .transform((value, originalValue) =>
              originalValue === "" || originalValue == null ? null : value
            )
            .nullable()
            .positive("Distância deve ser positiva"),
          latitude: Yup.string().test(
            "is-valid-latitude",
            "Latitude inválida",
            (value) => {
              if (!value) return true;
              const num = Number(value);
              return !Number.isNaN(num) && num >= -90 && num <= 90;
            }
          ),
          longitude: Yup.string().test(
            "is-valid-longitude",
            "Longitude inválida",
            (value) => {
              if (!value) return true;
              const num = Number(value);
              return !Number.isNaN(num) && num >= -180 && num <= 180;
            }
          ),
          howToArrive: Yup.string().required("Como chegar obrigatório"),
          elevationGain: Yup.number()
            .transform((value, originalValue) =>
              originalValue === "" || originalValue == null ? null : value
            )
            .nullable()
            .positive("Elevação deve ser positiva"),
          tags: Yup.array().of(Yup.string()),
          categories: Yup.array()
            .of(Yup.string())
            .min(1, "Selecione pelo menos uma categoria"),
          photo: Yup.string(),
          stampImage: Yup.string().nullable(),
          images: Yup.array(),
          schedules: Yup.array(),
          placeToEatIds: Yup.array().of(Yup.string()),
          placeToSleepIds: Yup.array().of(Yup.string()),
          guideIds: Yup.array().of(Yup.string()),
          producerIds: Yup.array().of(Yup.string()),
          artisanIds: Yup.array().of(Yup.string()),
        });

        await schema.validate(formDataWithSchedules, {
          abortEarly: false,
        });

        const jsonData = {
          name: formDataWithSchedules.name,
          description: formDataWithSchedules.description,
          difficulty: formDataWithSchedules.difficulty || null,
          estimatedTime: emptyToNull(formDataWithSchedules.estimatedTime),
          distance: emptyToNull(formDataWithSchedules.distance),
          latitude: formDataWithSchedules.latitude
            ? Number(formDataWithSchedules.latitude)
            : undefined,
          longitude: formDataWithSchedules.longitude
            ? Number(formDataWithSchedules.longitude)
            : undefined,
          howToArrive: formDataWithSchedules.howToArrive,
          elevationGain: emptyToNull(formDataWithSchedules.elevationGain),
          tags: formDataWithSchedules.tags || [],
          categoryIds: formDataWithSchedules.categories || [],
          photo: formDataWithSchedules.photo,
          stampImage:
            method === "edit"
              ? formDataWithSchedules.stampImage ?? null
              : formDataWithSchedules.stampImage,
          images: formDataWithSchedules.images,
          schedules: formDataWithSchedules.schedules,
          placeToEatIds: formDataWithSchedules.placeToEatIds || [],
          placeToSleepIds: formDataWithSchedules.placeToSleepIds || [],
          guideIds: formDataWithSchedules.guideIds || [],
          producerIds: formDataWithSchedules.producerIds || [],
          artisanIds: formDataWithSchedules.artisanIds || [],
        };

        const methods = {
          edit: async () => api.put(url, jsonData),
          add: async () => api.post(url, jsonData),
        };

        const response = await methods[method]();

        if (response.data) {
          addToast({
            type: "success",
            title: "Atração Cadastrada/Alterada!",
            description: "Atração cadastrada/alterada com sucesso!",
          });
        }

        navigate("/atracoes");
      } catch (err: any) {
        console.log(err);
        if (err instanceof Yup.ValidationError) {
          const errors = getValidationErrors(err);
          console.log(errors);
          formRef.current?.setErrors(errors);
          return;
        }

        addToast({
          type: "error",
          title: "Erro no Cadastro/Atualização!",
          description: err.response?.data?.error || "Erro inesperado",
        });
      }
    },
    [addToast, url, method, navigate, schedules]
  );

  return (
    <Container>
      <Form
        initialData={initialData}
        ref={formRef}
        onSubmit={handleSubmit}
        placeholder={undefined}
        onPointerEnterCapture={undefined}
        onPointerLeaveCapture={undefined}
      >
        <FormStep>
          <StepNumber>1</StepNumber>
          <StepContent>
            <StepTitle>Informações Básicas</StepTitle>
            <Input name="name" icon={FiMapPin} placeholder="Nome da Atração" />
            <Textarea
              name="description"
              placeholder="Descreva a atração, suas características, o que o visitante pode esperar..."
              {...{ rows: 6 }}
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>2</StepNumber>
          <StepContent>
            <StepTitle>Categorias</StepTitle>
            <MultiSelectCategories
              name="categories"
              placeholder="Selecione as categorias da atração"
              categoryType={CategoryType.ATTRACTIONS}
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>3</StepNumber>
          <StepContent>
            <StepTitle>Características da Atração</StepTitle>
            <div className="form-grid">
              <Select
                name="difficulty"
                options={DIFICULTY_OPTIONS}
                placeholder="Dificuldade (opcional)"
                isClearable
                defaultValue={
                  initialData?.difficulty
                    ? DIFICULTY_OPTIONS.find(
                        (option) => option.value === initialData.difficulty
                      )
                    : undefined
                }
              />
              <Input
                name="estimatedTime"
                type="number"
                icon={FiClock}
                placeholder="Tempo estimado (minutos) - opcional"
              />
              <Input
                name="distance"
                type="number"
                icon={FiMapPin}
                placeholder="Distância da trilha (metros) - opcional"
              />
              <Input
                name="elevationGain"
                type="number"
                icon={FiTrendingUp}
                placeholder="Elevação (metros) - opcional"
              />
            </div>
          </StepContent>
        </FormStep>


        <FormStep>
          <StepNumber>4</StepNumber>
          <StepContent>
            <StepTitle>Lugares próximos</StepTitle>
            <StepHint>
              Associe restaurantes, pousadas, guias, produtores e artesãos
              próximos desta atração. Eles aparecem nas abas da ficha no
              aplicativo.
            </StepHint>
            <FieldLabel>Onde comer (restaurantes)</FieldLabel>
            <MultiSelectSearch
              name="placeToEatIds"
              endpoint="/places-to-eat?isActive=true"
              placeholder="Selecione os restaurantes próximos"
              emptyMessage="Nenhum restaurante disponível"
              loadingMessage="Carregando restaurantes..."
              errorDescription="Erro ao carregar restaurantes"
              selectedLabel={(count) =>
                `${count} restaurante(s) selecionado(s)`
              }
            />
            <FieldLabel>Onde dormir (pousadas)</FieldLabel>
            <MultiSelectSearch
              name="placeToSleepIds"
              endpoint="/places-to-sleep?isActive=true"
              placeholder="Selecione as pousadas próximas"
              emptyMessage="Nenhuma pousada disponível"
              loadingMessage="Carregando pousadas..."
              errorDescription="Erro ao carregar pousadas"
              selectedLabel={(count) =>
                `${count} pousada(s) selecionada(s)`
              }
            />
            <FieldLabel>Guias</FieldLabel>
            <MultiSelectSearch
              name="guideIds"
              endpoint="/guides?isActive=true"
              placeholder="Selecione os guias próximos"
              emptyMessage="Nenhum guia disponível"
              loadingMessage="Carregando guias..."
              errorDescription="Erro ao carregar guias"
              selectedLabel={(count) => `${count} guia(s) selecionado(s)`}
            />
            <FieldLabel>Produtores</FieldLabel>
            <MultiSelectSearch
              name="producerIds"
              endpoint="/producers?isActive=true"
              placeholder="Selecione os produtores próximos"
              emptyMessage="Nenhum produtor disponível"
              loadingMessage="Carregando produtores..."
              errorDescription="Erro ao carregar produtores"
              selectedLabel={(count) =>
                `${count} produtor(es) selecionado(s)`
              }
            />
            <FieldLabel>Artesãos</FieldLabel>
            <MultiSelectSearch
              name="artisanIds"
              endpoint="/artisans?isActive=true"
              placeholder="Selecione os artesãos próximos"
              emptyMessage="Nenhum artesão disponível"
              loadingMessage="Carregando artesãos..."
              errorDescription="Erro ao carregar artesãos"
              selectedLabel={(count) =>
                `${count} artesão(s) selecionado(s)`
              }
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>5</StepNumber>
          <StepContent>
            <StepTitle>Localização</StepTitle>
            <div className="form-flex">
              <Input
                name="latitude"
                type="number"
                step="any"
                placeholder="Latitude (-90 a 90)"
              />
              <Input
                name="longitude"
                type="number"
                step="any"
                placeholder="Longitude (-180 a 180)"
              />
            </div>
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>6</StepNumber>
          <StepContent>
            <StepTitle>Como Chegar</StepTitle>
            <Textarea
              name="howToArrive"
              placeholder="Descreva como chegar à atração, instruções detalhadas, pontos de referência..."
              {...{ rows: 4 }}
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>7</StepNumber>
          <StepContent>
            <StepTitle>Tags</StepTitle>
            <MultiSelectTags
              name="tags"
              placeholder="Selecione as tags da atração"
              tagType={TagType.ATTRACTIONS}
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>8</StepNumber>
          <StepContent>
            <StepTitle>Foto Principal</StepTitle>
            <FileUpload
              name="photo"
              placeholder="Selecione a foto principal da atração"
              accept="image/*"
              maxSize={5}
              existingPhoto={
                initialData?.photo && initialData?.photoUrl
                  ? {
                      key: initialData.photo,
                      photoUrl: initialData.photoUrl,
                    }
                  : undefined
              }
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>9</StepNumber>
          <StepContent>
            <StepTitle>Carimbo do Passaporte</StepTitle>
            <FileUpload
              name="stampImage"
              placeholder="Selecione a imagem do carimbo (opcional)"
              accept="image/*"
              maxSize={5}
              existingPhoto={
                initialData?.stampImage && initialData?.stampImageUrl
                  ? {
                      key: initialData.stampImage,
                      photoUrl: initialData.stampImageUrl,
                    }
                  : undefined
              }
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>10</StepNumber>
          <StepContent>
            <StepTitle>Horários de Funcionamento</StepTitle>
            <ScheduleForm
              name="schedules"
              schedules={schedules}
              onChange={setSchedules}
            />
          </StepContent>
        </FormStep>

        <FormStep>
          <StepNumber>11</StepNumber>
          <StepContent>
            <StepTitle>Imagens</StepTitle>
            <FileUploadMultiple
              name="images"
              placeholder="Selecione imagens ou arraste os arquivos aqui."
              accept="image/*"
              maxSize={5}
              existingImages={
                initialData?.images?.map((img) => {
                  return {
                    key: img.image,
                    imageUrl: img.imageUrl,
                    name: img.image,
                  };
                }) || []
              }
            />
          </StepContent>
        </FormStep>

        {supportsTrailFile ? (
          <FormStep>
            <StepNumber>12</StepNumber>
            <StepContent>
              <StepTitle>Trilha (arquivo KMZ/KML)</StepTitle>
              <AttractionTrailFile
                attractionId={attractionId}
                initialData={initialData}
                onApplySummary={applyTrailSummary}
              />
            </StepContent>
          </FormStep>
        ) : null}

        <FormActions>
          <BackButton type="button" onClick={() => navigate("/atracoes")}>
            <FiArrowLeft size={20} />
            Voltar
          </BackButton>

          <SaveButton type="submit">
            <FiSave size={20} />
            {method === "add" ? "Cadastrar Atração" : "Atualizar Atração"}
          </SaveButton>
        </FormActions>
      </Form>
    </Container>
  );
};

export default FormAttraction;
