package com.lara.dashboard.controller;

import com.lara.dashboard.dto.SessionConversationResponse;
import com.lara.dashboard.service.SessionService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = FamilyController.class)
@AutoConfigureMockMvc
public class FamilyControllerConversationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SessionService sessionService;
    
    @MockBean
    private com.lara.dashboard.service.FamilyDashboardService familyDashboardService;

    @MockBean
    private com.lara.dashboard.security.JwtUtil jwtUtil;

    @MockBean
    private com.lara.dashboard.security.UserDetailsServiceImpl userDetailsService;

    @Test
    @WithMockUser(username = "parent@example.com")
    public void testGetConversation() throws Exception {
        String sessionUuid = "d3984dd2-bf10-4eb4-b948-5a6aca8b0d72";
        
        SessionConversationResponse mockResponse = SessionConversationResponse.builder()
                .sessionUuid(sessionUuid)
                .status("COMPLETED")
                .messages(List.of(
                        SessionConversationResponse.Message.builder()
                                .id("turn-1-child")
                                .speaker("child")
                                .text("Hello Lara")
                                .timestamp("2026-07-22T12:20:10Z")
                                .build(),
                        SessionConversationResponse.Message.builder()
                                .id("turn-1-lara")
                                .speaker("lara")
                                .text("Hello child")
                                .timestamp("2026-07-22T12:20:11Z")
                                .build()
                ))
                .build();

        Mockito.when(sessionService.getConversation("parent@example.com", sessionUuid))
                .thenReturn(mockResponse);

        mockMvc.perform(get("/api/family/sessions/{sessionUuid}/conversation", sessionUuid))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionUuid").value(sessionUuid))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.messages[0].id").value("turn-1-child"))
                .andExpect(jsonPath("$.messages[0].speaker").value("child"))
                .andExpect(jsonPath("$.messages[0].text").value("Hello Lara"))
                .andExpect(jsonPath("$.messages[1].id").value("turn-1-lara"))
                .andExpect(jsonPath("$.messages[1].speaker").value("lara"))
                .andExpect(jsonPath("$.messages[1].text").value("Hello child"));
    }
}
