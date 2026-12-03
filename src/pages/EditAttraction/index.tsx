import React, { useEffect, useState } from "react";
import { useParams } from "react-router";

import FormAttraction from "../../components/FormAttraction";
import GoBack from "../../components/GoBack";
import api from "../../services/api";
import { AttractionFormData } from "../../types/Attraction";
import { attractionFormCategoryIds } from "../../utils/attractionCategories";
import { useToast } from "../../hooks/toast";

import { Container, Content, ContentPage } from "./styles";

const EditAttraction: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { addToast } = useToast();
  const [attraction, setAttraction] = useState<AttractionFormData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      api
        .get(`/attractions/${id}`)
        .then((response) => {
          const attractionData = response.data;
          console.log({ attractionData });

          // const mappedData = {
          //   ...attractionData,
          //   categoryId: {
          //     value: attractionData.categoryId,
          //     label: attractionData.category.name,
          //   },
          //   difficulty: {
          //     value: attractionData.difficulty,
          //     label: DificultyText[attractionData.difficulty as Dificulty],
          //   },
          //   images: attractionData.images || [],
          //   schedules:
          //     attractionData.schedules?.map((schedule: any) => ({
          //       dayOfWeek: schedule.dayOfWeek,
          //       openingTime: schedule.openingTime?.substring(0, 5) || "08:00",
          //       closingTime: schedule.closingTime?.substring(0, 5) || "18:00",
          //       isClosed: schedule.isClosed,
          //     })) || [],
          // };

          const mappedData = {
            ...attractionData,
            categories: attractionFormCategoryIds(attractionData),
            tags:
              attractionData.tags?.map((item: any) =>
                typeof item === "string" ? item : item.tagId
              ) || [],
            placeToEatIds:
              attractionData.placesToEat?.map(
                (item: { placeToEatId: string }) => item.placeToEatId
              ) || [],
            placeToSleepIds:
              attractionData.placesToSleep?.map(
                (item: { placeToSleepId: string }) => item.placeToSleepId
              ) || [],
            guideIds:
              attractionData.guides?.map(
                (item: { guideId: string }) => item.guideId
              ) || [],
            producerIds:
              attractionData.producers?.map(
                (item: { producerId: string }) => item.producerId
              ) || [],
            artisanIds:
              attractionData.artisans?.map(
                (item: { artisanId: string }) => item.artisanId
              ) || [],
          };

          setAttraction(mappedData);
        })
        .catch(() => {
          addToast({
            type: "error",
            title: "Erro",
            description: "Erro ao carregar dados da atração",
          });
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, addToast]);

  if (loading) {
    return (
      <Container>
        <ContentPage>
          <Content>
            <p>Carregando...</p>
          </Content>
        </ContentPage>
      </Container>
    );
  }

  if (!attraction) {
    return (
      <Container>
        <ContentPage>
          <Content>
            <GoBack />
            <p>Atração não encontrada</p>
          </Content>
        </ContentPage>
      </Container>
    );
  }

  return (
    <Container>
      <ContentPage>
        <Content>
          <GoBack />

          <h1>Editar Atração Turística</h1>

          <FormAttraction
            url={`/attractions/${id}`}
            method="edit"
            attractionId={id}
            initialData={attraction}
          />
        </Content>
      </ContentPage>
    </Container>
  );
};

export default EditAttraction;
